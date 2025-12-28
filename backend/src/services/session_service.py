"""
Session Creation Service
Creates and manages learning sessions for Libbers.
"""
import logging
from datetime import datetime
from typing import List, Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import LearningSession, MadLib, Blank, User
from ..models.enums import SessionStatus, UserRole, MadLibStatus

logger = logging.getLogger(__name__)


class SessionService:
    """Service for creating and managing learning sessions."""

    @staticmethod
    def create_session(
        db: Session,
        mad_lib_id: UUID,
        libber_id: UUID,
        blank_ids: List[UUID],
    ) -> LearningSession:
        """
        Create a new learning session for a Libber.

        A session contains exactly 3 blanks from the same mad lib.
        Automatically calculates the session number for this Libber.

        Args:
            db: Database session
            mad_lib_id: ID of the mad lib
            libber_id: ID of the Libber
            blank_ids: List of exactly 3 blank UUIDs

        Returns:
            Created LearningSession

        Raises:
            ValueError: If validation fails
        """
        # Validate mad lib exists and is submitted
        mad_lib = db.query(MadLib).filter(MadLib.id == mad_lib_id).first()
        if not mad_lib:
            raise ValueError(f"MadLib {mad_lib_id} not found")

        if mad_lib.status not in (MadLibStatus.SUBMITTED, MadLibStatus.IN_PROGRESS):
            raise ValueError(
                f"MadLib must be submitted or in progress, got {mad_lib.status}"
            )

        # Validate libber exists and has correct role
        libber = db.query(User).filter(User.id == libber_id).first()
        if not libber:
            raise ValueError(f"Libber {libber_id} not found")

        if libber.role != UserRole.LIBBER.value:
            raise ValueError(f"User {libber_id} must be a Libber, got {libber.role}")

        # Validate exactly 3 blanks
        if len(blank_ids) != 3:
            raise ValueError(f"Session must have exactly 3 blanks, got {len(blank_ids)}")

        # Validate all blanks belong to this mad lib
        blanks = db.query(Blank).filter(Blank.id.in_(blank_ids)).all()
        if len(blanks) != 3:
            raise ValueError(
                f"Not all blanks found. Requested {len(blank_ids)}, found {len(blanks)}"
            )

        for blank in blanks:
            if blank.mad_lib_id != mad_lib_id:
                raise ValueError(
                    f"Blank {blank.id} does not belong to MadLib {mad_lib_id}"
                )

        # Calculate session number for this Libber
        existing_count = (
            db.query(LearningSession)
            .filter(
                LearningSession.mad_lib_id == mad_lib_id,
                LearningSession.libber_id == libber_id,
            )
            .count()
        )
        session_number = existing_count + 1

        # Create session
        learning_session = LearningSession(
            mad_lib_id=mad_lib_id,
            libber_id=libber_id,
            session_number=session_number,
            blank_ids=blank_ids,
            status=SessionStatus.PENDING,
        )

        db.add(learning_session)
        db.commit()
        db.refresh(learning_session)

        logger.info(
            f"Created learning session {learning_session.id} for libber {libber_id}, "
            f"session #{session_number} with {len(blank_ids)} blanks"
        )

        return learning_session

    @staticmethod
    def get_next_session_for_libber(
        db: Session,
        libber_id: UUID,
        mad_lib_id: Optional[UUID] = None,
    ) -> Optional[LearningSession]:
        """
        Get the next pending session for a Libber.

        Args:
            db: Database session
            libber_id: ID of the Libber
            mad_lib_id: Optional specific mad lib to get session for

        Returns:
            Next pending LearningSession or None if no pending sessions
        """
        query = db.query(LearningSession).filter(
            LearningSession.libber_id == libber_id,
            LearningSession.status == SessionStatus.PENDING,
        )

        if mad_lib_id:
            query = query.filter(LearningSession.mad_lib_id == mad_lib_id)

        # Order by created_at to get oldest pending session first
        session = query.order_by(LearningSession.created_at).first()

        return session

    @staticmethod
    def get_in_progress_session(
        db: Session,
        libber_id: UUID,
    ) -> Optional[LearningSession]:
        """
        Get the current in-progress session for a Libber.

        A Libber can only have one session in progress at a time.

        Args:
            db: Database session
            libber_id: ID of the Libber

        Returns:
            In-progress LearningSession or None
        """
        session = (
            db.query(LearningSession)
            .filter(
                LearningSession.libber_id == libber_id,
                LearningSession.status == SessionStatus.IN_PROGRESS,
            )
            .first()
        )

        return session

    @staticmethod
    def get_session(
        db: Session,
        session_id: UUID,
    ) -> Optional[LearningSession]:
        """
        Get a learning session by ID.

        Args:
            db: Database session
            session_id: Session ID

        Returns:
            LearningSession or None if not found
        """
        return db.query(LearningSession).filter(LearningSession.id == session_id).first()

    @staticmethod
    def create_sessions_for_mad_lib(
        db: Session,
        mad_lib_id: UUID,
        libber_ids: List[UUID],
        blanks_per_session: int = 3,
    ) -> List[LearningSession]:
        """
        Create sessions for multiple Libbers for a mad lib.

        Divides blanks into groups of 3 and creates sessions for each Libber.
        If there are extra blanks (not divisible by 3), they are distributed
        across sessions.

        Args:
            db: Database session
            mad_lib_id: ID of the mad lib
            libber_ids: List of Libber IDs to create sessions for
            blanks_per_session: Number of blanks per session (default 3)

        Returns:
            List of created LearningSession objects

        Raises:
            ValueError: If validation fails
        """
        # Get mad lib and its blanks
        mad_lib = db.query(MadLib).filter(MadLib.id == mad_lib_id).first()
        if not mad_lib:
            raise ValueError(f"MadLib {mad_lib_id} not found")

        blanks = (
            db.query(Blank)
            .filter(Blank.mad_lib_id == mad_lib_id)
            .order_by(Blank.position_in_story)
            .all()
        )

        if len(blanks) < blanks_per_session:
            raise ValueError(
                f"MadLib has {len(blanks)} blanks, need at least {blanks_per_session}"
            )

        # Group blanks into sessions
        blank_groups = []
        for i in range(0, len(blanks), blanks_per_session):
            group = blanks[i : i + blanks_per_session]
            if len(group) == blanks_per_session:
                blank_groups.append([blank.id for blank in group])

        # Create sessions for each Libber
        created_sessions = []
        for libber_id in libber_ids:
            for blank_ids in blank_groups:
                try:
                    session = SessionService.create_session(
                        db=db,
                        mad_lib_id=mad_lib_id,
                        libber_id=libber_id,
                        blank_ids=blank_ids,
                    )
                    created_sessions.append(session)
                except ValueError as e:
                    logger.warning(
                        f"Failed to create session for libber {libber_id}: {e}"
                    )
                    continue

        logger.info(
            f"Created {len(created_sessions)} sessions for {len(libber_ids)} Libbers "
            f"from {len(blank_groups)} blank groups"
        )

        return created_sessions

    @staticmethod
    def list_sessions(
        db: Session,
        libber_id: Optional[UUID] = None,
        mad_lib_id: Optional[UUID] = None,
        status: Optional[SessionStatus] = None,
        limit: int = 100,
        offset: int = 0,
    ) -> List[LearningSession]:
        """
        List learning sessions with optional filters.

        Args:
            db: Database session
            libber_id: Optional filter by Libber
            mad_lib_id: Optional filter by MadLib
            status: Optional filter by status
            limit: Maximum results to return
            offset: Number of results to skip

        Returns:
            List of LearningSession objects
        """
        query = db.query(LearningSession)

        if libber_id:
            query = query.filter(LearningSession.libber_id == libber_id)

        if mad_lib_id:
            query = query.filter(LearningSession.mad_lib_id == mad_lib_id)

        if status:
            query = query.filter(LearningSession.status == status)

        sessions = (
            query.order_by(LearningSession.created_at.desc())
            .limit(limit)
            .offset(offset)
            .all()
        )

        return sessions
