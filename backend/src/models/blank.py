"""Blank model for mad lib word positions."""
from typing import TYPE_CHECKING
from uuid import UUID

from sqlalchemy import Integer, String, Text, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID as PGUUID, JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .base import Base, UUIDMixin, TimestampMixin
from .enums import BlankType, BlankStatus

if TYPE_CHECKING:
    from .madlib import MadLib
    from .learning_activity import LearningActivity
    from .word_submission import WordSubmission


class Blank(Base, UUIDMixin, TimestampMixin):
    """
    Blank model representing a word position in a mad lib.

    Supports both traditional parts of speech (noun, verb, etc.) and
    relational word types (rhyme, homophone, synonym, antonym) that
    reference another word in the story.

    For relational blanks, reference_word and reference_position must be set
    to indicate which word the blank relates to.
    """

    __tablename__ = "blanks"

    # Foreign keys
    mad_lib_id: Mapped[UUID] = mapped_column(
        PGUUID(as_uuid=True),
        ForeignKey("madlibs.id"),
        nullable=False,
    )

    # Position and context
    position_in_story: Mapped[int] = mapped_column(Integer, nullable=False)
    context_before: Mapped[str] = mapped_column(String(50), nullable=False, default="")
    context_after: Mapped[str] = mapped_column(String(50), nullable=False, default="")

    # Blank definition
    blank_type: Mapped[BlankType] = mapped_column(
        Enum(BlankType, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
    )
    original_word: Mapped[str] = mapped_column(String(100), nullable=False)
    hint: Mapped[str | None] = mapped_column(Text)

    # Relational blank fields (for homophone, synonym, antonym, rhyme)
    reference_word: Mapped[str | None] = mapped_column(String(100))
    reference_position: Mapped[int | None] = mapped_column(Integer)

    # Educational content
    educational_content: Mapped[dict] = mapped_column(
        JSONB,
        nullable=False,
        default=dict,
    )
    # Structure:
    # {
    #   "definition": str,
    #   "examples": [str],
    #   "reference_word": str (for relational blanks),
    #   "mini_game_type": str,
    #   "mini_game_data": {}
    # }

    # Finalization
    final_word_submission_id: Mapped[UUID | None] = mapped_column(
        PGUUID(as_uuid=True),
        # Will be foreign key to WordSubmission once that model exists
    )

    # Status
    status: Mapped[BlankStatus] = mapped_column(
        Enum(BlankStatus, values_callable=lambda x: [e.value for e in x]),
        nullable=False,
        default=BlankStatus.PENDING,
    )

    # Relationships
    madlib: Mapped["MadLib"] = relationship("MadLib", back_populates="blanks")
    learning_activities: Mapped[list["LearningActivity"]] = relationship(
        "LearningActivity",
        back_populates="blank",
        cascade="all, delete-orphan",
    )
    word_submissions: Mapped[list["WordSubmission"]] = relationship(
        "WordSubmission",
        back_populates="blank",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return (
            f"<Blank {self.id} type={self.blank_type} "
            f"pos={self.position_in_story} original={self.original_word}>"
        )

    def is_relational(self) -> bool:
        """Check if this is a relational blank (requires reference word)."""
        return self.blank_type in (
            BlankType.HOMOPHONE,
            BlankType.SYNONYM,
            BlankType.ANTONYM,
            BlankType.RHYME,
        )

    def validate_relational_fields(self) -> tuple[bool, str]:
        """
        Validate that relational blanks have required reference fields.

        Returns:
            Tuple of (is_valid, error_message)
        """
        if self.is_relational():
            if not self.reference_word or self.reference_position is None:
                return (
                    False,
                    f"Relational blank type {self.blank_type} requires "
                    f"reference_word and reference_position",
                )
        else:
            # Non-relational blanks should not have reference fields
            if self.reference_word or self.reference_position is not None:
                return (
                    False,
                    f"Non-relational blank type {self.blank_type} should not have "
                    f"reference_word or reference_position",
                )

        return (True, "")

    def get_display_context(self, max_chars: int = 100) -> str:
        """
        Get formatted context string for display.

        Args:
            max_chars: Maximum total characters for context

        Returns:
            Formatted string like "...context before ___ context after..."
        """
        blank_marker = "___"
        total = len(self.context_before) + len(blank_marker) + len(self.context_after)

        if total <= max_chars:
            return f"{self.context_before}{blank_marker}{self.context_after}"

        # Trim context to fit
        remaining = max_chars - len(blank_marker) - 6  # 6 for ellipses
        before_chars = remaining // 2
        after_chars = remaining - before_chars

        before = self.context_before[-before_chars:] if before_chars > 0 else ""
        after = self.context_after[:after_chars] if after_chars > 0 else ""

        return f"...{before}{blank_marker}{after}..."

    def set_educational_content(
        self,
        definition: str,
        examples: list[str],
        mini_game_type: str | None = None,
        mini_game_data: dict | None = None,
    ) -> None:
        """
        Set educational content for this blank.

        Args:
            definition: Definition of the blank type or reference relationship
            examples: Example words or phrases
            mini_game_type: Type of educational mini-game
            mini_game_data: Data for the mini-game
        """
        self.educational_content = {
            "definition": definition,
            "examples": examples,
            "mini_game_type": mini_game_type,
            "mini_game_data": mini_game_data or {},
        }

        # Add reference word for relational blanks
        if self.is_relational() and self.reference_word:
            self.educational_content["reference_word"] = self.reference_word
