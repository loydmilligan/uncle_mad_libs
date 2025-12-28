"""Audio narration service for story books."""
import logging
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..integrations.elevenlabs_client import ElevenLabsClient
from ..integrations.s3_client import S3Client
from ..models import StoryBook
from ..models.enums import NarrationType

logger = logging.getLogger(__name__)


class NarrationService:
    """Service for generating and managing story book narration."""

    def __init__(self):
        self.tts_client = ElevenLabsClient()
        self.s3_client = S3Client()

    async def generate_tts_narration(
        self,
        db: Session,
        storybook_id: UUID,
        story_text: str,
        narration_style: str = "storyteller",
    ) -> str:
        """
        Generate TTS narration for a story book.

        Args:
            db: Database session
            storybook_id: Story book ID
            story_text: Full story text to narrate
            narration_style: Narration style (storyteller, dramatic, calm)

        Returns:
            URL of uploaded narration audio
        """
        logger.info(f"Generating TTS narration for storybook {storybook_id}")

        # Generate audio with ElevenLabs
        audio_data = await self.tts_client.generate_narration(
            story_text=story_text,
            narration_style=narration_style,
        )

        # Upload to S3
        file_path = f"storybooks/{storybook_id}/narration.mp3"
        audio_url = await self.s3_client.upload_file(
            file_data=audio_data,
            file_path=file_path,
            content_type="audio/mpeg",
        )

        # Update storybook
        storybook = db.query(StoryBook).filter(StoryBook.id == storybook_id).first()
        if storybook:
            storybook.narration_type = NarrationType.TTS
            storybook.narration_url = audio_url
            # Duration would need to be calculated from audio file
            db.commit()

        logger.info(f"TTS narration generated: {audio_url}")

        return audio_url

    async def upload_recorded_narration(
        self,
        db: Session,
        storybook_id: UUID,
        audio_data: bytes,
        content_type: str = "audio/mpeg",
    ) -> str:
        """
        Upload Uncle Mat's recorded narration.

        Args:
            db: Database session
            storybook_id: Story book ID
            audio_data: Audio file data
            content_type: Audio content type

        Returns:
            URL of uploaded narration
        """
        logger.info(f"Uploading recorded narration for storybook {storybook_id}")

        # Upload to S3
        file_path = f"storybooks/{storybook_id}/narration_recorded.mp3"
        audio_url = await self.s3_client.upload_file(
            file_data=audio_data,
            file_path=file_path,
            content_type=content_type,
        )

        # Update storybook
        storybook = db.query(StoryBook).filter(StoryBook.id == storybook_id).first()
        if storybook:
            storybook.narration_type = NarrationType.RECORDED
            storybook.narration_url = audio_url
            db.commit()

        logger.info(f"Recorded narration uploaded: {audio_url}")

        return audio_url
