"""Enum types for database models."""
import enum


class UserRole(str, enum.Enum):
    """User role types."""

    UNCLE_MAT = "uncle_mat"
    LIBBER = "libber"


class GroupMemberStatus(str, enum.Enum):
    """Group member status types."""

    ACTIVE = "active"
    INVITED = "invited"
    INACTIVE = "inactive"


class StoryType(str, enum.Enum):
    """Story type categories."""

    FAIRY_TALE = "fairy_tale"
    MORAL_STORY = "moral_story"
    SHORT_STORY = "short_story"


class StoryStatus(str, enum.Enum):
    """Story status lifecycle."""

    DRAFT = "draft"
    FINALIZED = "finalized"
    MADLIBIZED = "madlibized"
    COMPLETED = "completed"


class BlankType(str, enum.Enum):
    """Blank type for mad libs - traditional POS and relational types."""

    # Traditional parts of speech
    NOUN = "noun"
    PROPER_NOUN = "proper_noun"
    VERB = "verb"
    ADJECTIVE = "adjective"
    ADVERB = "adverb"
    INTERJECTION = "interjection"
    INTERROGATIVE = "interrogative"

    # Relational word concepts (reference other words)
    HOMOPHONE = "homophone"
    SYNONYM = "synonym"
    ANTONYM = "antonym"
    RHYME = "rhyme"


class BlankStatus(str, enum.Enum):
    """Blank status in mad lib workflow."""

    PENDING = "pending"
    IN_SESSION = "in_session"
    SUBMITTED = "submitted"
    FINALIZED = "finalized"


class MadLibStatus(str, enum.Enum):
    """Mad lib status lifecycle."""

    DRAFT = "draft"
    SUBMITTED = "submitted"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"


class SessionStatus(str, enum.Enum):
    """Learning session status."""

    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    ABANDONED = "abandoned"


class ActivityType(str, enum.Enum):
    """Learning activity types."""

    DEFINITION = "definition"
    EXAMPLES = "examples"
    MINI_GAME = "mini_game"
    WORD_USAGE = "word_usage"
    RELATIONAL_CHALLENGE = "relational_challenge"


class InputMethod(str, enum.Enum):
    """Word input method."""

    VOICE = "voice"
    TEXT = "text"


class ModerationStatus(str, enum.Enum):
    """Content moderation status."""

    PENDING = "pending"
    APPROVED = "approved"
    FLAGGED = "flagged"
    REJECTED = "rejected"


class VideoGenerationStatus(str, enum.Enum):
    """Video generation workflow status."""

    PENDING = "pending"
    PROCESSING = "processing"
    COMPLETED = "completed"
    FAILED = "failed"


class EncouragementType(str, enum.Enum):
    """Feedback message type."""

    PRAISE = "praise"
    SUGGESTION = "suggestion"
    QUESTION = "question"
    GENERAL = "general"


class AssetType(str, enum.Enum):
    """Story book asset types."""

    VIDEO = "video"
    IMAGE = "image"
    TRANSITION_IMAGE = "transition_image"


class NarrationType(str, enum.Enum):
    """Story book narration type."""

    RECORDED = "recorded"
    TTS = "tts"
    NONE = "none"


class StoryBookStatus(str, enum.Enum):
    """Story book assembly status."""

    DRAFT = "draft"
    ASSEMBLING = "assembling"
    COMPLETED = "completed"
    PUBLISHED = "published"


class NotificationType(str, enum.Enum):
    """Notification types."""

    NEW_BLANKS = "new_blanks"
    VIDEO_READY = "video_ready"
    STORY_COMPLETE = "story_complete"
    FEEDBACK_RECEIVED = "feedback_received"
    SESSION_REMINDER = "session_reminder"


class NotificationChannel(str, enum.Enum):
    """Notification delivery channels."""

    PUSH = "push"
    IN_APP = "in_app"
    EMAIL = "email"


class RelatedEntityType(str, enum.Enum):
    """Related entity types for notifications."""

    MAD_LIB = "mad_lib"
    VIDEO = "video"
    STORY_BOOK = "story_book"
    FEEDBACK_MESSAGE = "feedback_message"
    LEARNING_SESSION = "learning_session"


class AssetType(str, enum.Enum):
    """Story book asset types."""

    VIDEO = "video"
    IMAGE = "image"
    AUDIO = "audio"


class NarrationType(str, enum.Enum):
    """Story book narration types."""

    NONE = "none"
    RECORDED = "recorded"  # Uncle Mat records their own voice
    TTS = "tts"  # Text-to-speech generated
    HYBRID = "hybrid"  # Mix of recorded and TTS


class StoryBookStatus(str, enum.Enum):
    """Story book status lifecycle."""

    DRAFT = "draft"
    ASSEMBLING = "assembling"  # Background task is assembling
    ASSEMBLED = "assembled"  # Assembly complete, ready for review
    PUBLISHED = "published"  # Published and available to Libbers
    ARCHIVED = "archived"
