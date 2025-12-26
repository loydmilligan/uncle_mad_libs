"""
Word Submission Service
Handles Libber word submissions with voice transcription and validation.
"""
import logging
from typing import Optional, Tuple
from uuid import UUID

from sqlalchemy.orm import Session

from ..models import WordSubmission, LearningSession, Blank, User
from ..models.enums import InputMethod, ModerationStatus, BlankStatus
from ..integrations.deepgram_client import DeepgramClient
from ..services.blank_validator import BlankValidator

logger = logging.getLogger(__name__)


class SubmissionService:
    """Service for creating and managing word submissions."""

    def __init__(
        self,
        deepgram_client: Optional[DeepgramClient] = None,
        blank_validator: Optional[BlankValidator] = None,
    ):
        """
        Initialize submission service.

        Args:
            deepgram_client: Deepgram STT client (creates new if not provided)
            blank_validator: Blank validator (creates new if not provided)
        """
        try:
            self.deepgram_client = deepgram_client or DeepgramClient()
        except ValueError:
            # Deepgram client will fail if API key not set - that's OK for dev
            logger.warning("Deepgram client not initialized - API key missing")
            self.deepgram_client = None

        self.blank_validator = blank_validator or BlankValidator()

    async def submit_word_via_text(
        self,
        db: Session,
        blank_id: UUID,
        session_id: UUID,
        libber_id: UUID,
        word: str,
    ) -> WordSubmission:
        """
        Submit a word via text input.

        Args:
            db: Database session
            blank_id: Blank ID
            session_id: Learning session ID
            libber_id: Libber user ID
            word: The submitted word

        Returns:
            Created WordSubmission

        Raises:
            ValueError: If validation fails
        """
        # Validate inputs
        self._validate_submission_inputs(
            db=db,
            blank_id=blank_id,
            session_id=session_id,
            libber_id=libber_id,
        )

        # Clean the word
        word = word.strip().lower()

        # Create submission
        submission = WordSubmission(
            blank_id=blank_id,
            session_id=session_id,
            libber_id=libber_id,
            word=word,
            input_method=InputMethod.TEXT,
            moderation_status=ModerationStatus.PENDING,
        )

        # Validate word format
        is_valid, error_msg = submission.validate_word()
        if not is_valid:
            raise ValueError(f"Invalid word format: {error_msg}")

        db.add(submission)
        db.commit()
        db.refresh(submission)

        logger.info(
            f"Created text word submission {submission.id}: '{word}' "
            f"for blank {blank_id}"
        )

        return submission

    async def submit_word_via_voice(
        self,
        db: Session,
        blank_id: UUID,
        session_id: UUID,
        libber_id: UUID,
        audio_data: bytes,
    ) -> Tuple[WordSubmission, str]:
        """
        Submit a word via voice input.

        Transcribes the audio using Deepgram and creates a submission.

        Args:
            db: Database session
            blank_id: Blank ID
            session_id: Learning session ID
            libber_id: Libber user ID
            audio_data: Audio file data as bytes

        Returns:
            Tuple of (WordSubmission, transcription_text)

        Raises:
            ValueError: If validation fails
            Exception: If transcription fails
        """
        # Validate inputs
        self._validate_submission_inputs(
            db=db,
            blank_id=blank_id,
            session_id=session_id,
            libber_id=libber_id,
        )

        # Transcribe audio
        if not self.deepgram_client:
            raise Exception(
                "Deepgram client not initialized. Check DEEPGRAM_API_KEY."
            )

        transcript, confidence = await self.deepgram_client.transcribe_audio(
            audio_data=audio_data,
            language="en-US",
            model=DeepgramClient.get_recommended_model(),
        )

        if not transcript:
            raise ValueError("Failed to transcribe audio - no speech detected")

        # Clean the transcription
        word = transcript.strip().lower()

        # Create submission
        submission = WordSubmission(
            blank_id=blank_id,
            session_id=session_id,
            libber_id=libber_id,
            word=word,
            input_method=InputMethod.VOICE,
            transcription_confidence=confidence,
            moderation_status=ModerationStatus.PENDING,
        )

        # Validate word format
        is_valid, error_msg = submission.validate_word()
        if not is_valid:
            raise ValueError(f"Invalid transcribed word: {error_msg}")

        db.add(submission)
        db.commit()
        db.refresh(submission)

        logger.info(
            f"Created voice word submission {submission.id}: '{word}' "
            f"(confidence: {confidence:.2f}) for blank {blank_id}"
        )

        return (submission, transcript)

    async def validate_submission(
        self,
        db: Session,
        submission_id: UUID,
    ) -> Tuple[bool, str, list]:
        """
        Validate a word submission against blank requirements.

        Uses BlankValidator to check if word matches blank type
        (for relational blanks like rhyme, homophone, etc.)

        Args:
            db: Database session
            submission_id: Word submission ID

        Returns:
            Tuple of (is_valid, feedback_message, suggestions)

        Raises:
            ValueError: If submission not found
        """
        submission = (
            db.query(WordSubmission)
            .filter(WordSubmission.id == submission_id)
            .first()
        )
        if not submission:
            raise ValueError(f"Word submission {submission_id} not found")

        # Get the blank
        blank = db.query(Blank).filter(Blank.id == submission.blank_id).first()
        if not blank:
            raise ValueError(f"Blank {submission.blank_id} not found")

        # Validate word against blank type
        is_valid, feedback, suggestions = await self.blank_validator.validate_word(
            word=submission.word,
            blank_type=blank.blank_type,
            reference_word=blank.reference_word,
        )

        logger.info(
            f"Validated submission {submission_id}: valid={is_valid}, "
            f"feedback='{feedback}'"
        )

        return (is_valid, feedback, suggestions)

    def _validate_submission_inputs(
        self,
        db: Session,
        blank_id: UUID,
        session_id: UUID,
        libber_id: UUID,
    ) -> None:
        """
        Validate that submission inputs are valid.

        Args:
            db: Database session
            blank_id: Blank ID
            session_id: Learning session ID
            libber_id: Libber user ID

        Raises:
            ValueError: If any validation fails
        """
        # Check session exists
        session = (
            db.query(LearningSession)
            .filter(LearningSession.id == session_id)
            .first()
        )
        if not session:
            raise ValueError(f"Learning session {session_id} not found")

        # Check blank exists and belongs to session
        if blank_id not in session.blank_ids:
            raise ValueError(
                f"Blank {blank_id} does not belong to session {session_id}"
            )

        blank = db.query(Blank).filter(Blank.id == blank_id).first()
        if not blank:
            raise ValueError(f"Blank {blank_id} not found")

        # Check libber exists and matches session
        if session.libber_id != libber_id:
            raise ValueError(
                f"Libber {libber_id} does not match session libber {session.libber_id}"
            )

        # Check for existing submission
        existing = (
            db.query(WordSubmission)
            .filter(
                WordSubmission.blank_id == blank_id,
                WordSubmission.libber_id == libber_id,
                WordSubmission.session_id == session_id,
            )
            .first()
        )
        if existing:
            raise ValueError(
                f"Libber {libber_id} has already submitted a word for blank {blank_id} "
                f"in session {session_id}"
            )

    @staticmethod
    def get_submission(
        db: Session,
        submission_id: UUID,
    ) -> Optional[WordSubmission]:
        """
        Get a word submission by ID.

        Args:
            db: Database session
            submission_id: Submission ID

        Returns:
            WordSubmission or None if not found
        """
        return (
            db.query(WordSubmission)
            .filter(WordSubmission.id == submission_id)
            .first()
        )

    @staticmethod
    def get_submissions_for_session(
        db: Session,
        session_id: UUID,
    ) -> list[WordSubmission]:
        """
        Get all word submissions for a session.

        Args:
            db: Database session
            session_id: Session ID

        Returns:
            List of WordSubmission objects
        """
        return (
            db.query(WordSubmission)
            .filter(WordSubmission.session_id == session_id)
            .all()
        )

    @staticmethod
    def get_submissions_for_blank(
        db: Session,
        blank_id: UUID,
    ) -> list[WordSubmission]:
        """
        Get all word submissions for a blank.

        Args:
            db: Database session
            blank_id: Blank ID

        Returns:
            List of WordSubmission objects
        """
        return (
            db.query(WordSubmission)
            .filter(WordSubmission.blank_id == blank_id)
            .order_by(WordSubmission.submitted_at)
            .all()
        )
