"""Video generation orchestration service."""
import logging
from datetime import datetime
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..integrations.runway_client import RunwayClient
from ..integrations.s3_client import S3Client
from ..models import Blank, LearningSession, Video, WordSubmission
from ..models.enums import VideoGenerationStatus
from .video_prompt_service import VideoPromptService

logger = logging.getLogger(__name__)


class VideoService:
    """
    Service for orchestrating AI video generation workflow.

    Coordinates:
    - Prompt generation
    - Video creation via Runway Gen-3
    - Storage in S3
    - CDN distribution via CloudFront
    - Status tracking
    """

    def __init__(self):
        """Initialize video service with required clients."""
        self.runway_client = RunwayClient()
        self.s3_client = S3Client()
        self.prompt_service = VideoPromptService()

    def create_video_for_submission(
        self,
        db: Session,
        word_submission_id: UUID,
    ) -> Video:
        """
        Create a new video generation task for a word submission.

        Args:
            db: Database session
            word_submission_id: ID of the word submission

        Returns:
            Video model with generation pending

        Raises:
            ValueError: If submission not found or invalid
        """
        # Get word submission
        submission = (
            db.query(WordSubmission)
            .filter(WordSubmission.id == word_submission_id)
            .first()
        )
        if not submission:
            raise ValueError(f"Word submission {word_submission_id} not found")

        # Get blank for context
        blank = db.query(Blank).filter(Blank.id == submission.blank_id).first()
        if not blank:
            raise ValueError(f"Blank {submission.blank_id} not found")

        # Generate prompt
        prompt = self.prompt_service.generate_prompt(db, submission)

        # Validate prompt
        if not self.prompt_service.validate_prompt(prompt):
            raise ValueError("Generated prompt failed validation")

        # Generate metadata
        metadata = self.prompt_service.generate_metadata(db, submission, blank)

        # Create video record
        video = Video(
            word_submission_id=word_submission_id,
            libber_id=submission.libber_id,
            session_id=submission.session_id,
            prompt_text=prompt,
            generation_metadata=metadata,
            status=VideoGenerationStatus.PENDING,
        )

        db.add(video)
        db.commit()
        db.refresh(video)

        logger.info(
            f"Created video generation task {video.id} for submission {word_submission_id}"
        )

        return video

    async def start_video_generation(
        self,
        db: Session,
        video_id: UUID,
    ) -> Video:
        """
        Start video generation using Runway Gen-3.

        Args:
            db: Database session
            video_id: Video ID

        Returns:
            Updated video model with processing status

        Raises:
            ValueError: If video not found or already processing
        """
        # Get video
        video = db.query(Video).filter(Video.id == video_id).first()
        if not video:
            raise ValueError(f"Video {video_id} not found")

        if video.status != VideoGenerationStatus.PENDING:
            raise ValueError(
                f"Video {video_id} is {video.status}, cannot start generation"
            )

        try:
            # Get blank for duration estimation
            submission = (
                db.query(WordSubmission)
                .filter(WordSubmission.id == video.word_submission_id)
                .first()
            )
            blank = db.query(Blank).filter(Blank.id == submission.blank_id).first()

            # Estimate duration
            duration = self.prompt_service.estimate_video_duration(blank.blank_type)

            # Start generation with Runway
            runway_task_id = await self.runway_client.generate_video(
                prompt=video.prompt_text,
                duration=duration,
                style="cartoon",
                aspect_ratio="16:9",
            )

            # Update video status
            video.start_processing(runway_task_id)

            db.commit()
            db.refresh(video)

            logger.info(
                f"Started video generation {video.id} with Runway task {runway_task_id}"
            )

            return video

        except Exception as e:
            logger.error(f"Failed to start video generation {video.id}: {str(e)}")
            video.mark_failed(f"Failed to start generation: {str(e)}")
            db.commit()
            raise

    async def check_video_status(
        self,
        db: Session,
        video_id: UUID,
    ) -> Video:
        """
        Check video generation status with Runway and update database.

        Args:
            db: Database session
            video_id: Video ID

        Returns:
            Updated video model

        Raises:
            ValueError: If video not found
        """
        # Get video
        video = db.query(Video).filter(Video.id == video_id).first()
        if not video:
            raise ValueError(f"Video {video_id} not found")

        if not video.runway_task_id:
            logger.warning(f"Video {video_id} has no Runway task ID")
            return video

        if video.status not in (
            VideoGenerationStatus.PENDING,
            VideoGenerationStatus.PROCESSING,
        ):
            logger.info(f"Video {video_id} already in terminal state: {video.status}")
            return video

        try:
            # Check status with Runway
            status_data = await self.runway_client.get_video_status(
                video.runway_task_id
            )

            runway_status = status_data["status"]

            if runway_status == "completed" and "video_url" in status_data:
                # Download and store video
                await self._store_completed_video(db, video, status_data)

            elif runway_status == "failed":
                error_msg = status_data.get("error", "Unknown error")
                video.mark_failed(error_msg)
                db.commit()

            # Video remains in processing state if still generating
            logger.info(f"Video {video_id} status: {runway_status}")

            db.refresh(video)
            return video

        except Exception as e:
            logger.error(f"Failed to check video status {video_id}: {str(e)}")
            raise

    async def _store_completed_video(
        self,
        db: Session,
        video: Video,
        status_data: dict,
    ) -> None:
        """
        Download video from Runway and store in S3/CloudFront.

        Args:
            db: Database session
            video: Video model
            status_data: Runway status response
        """
        try:
            video_url = status_data["video_url"]
            metadata = status_data.get("metadata", {})

            # Download video from Runway
            import httpx

            async with httpx.AsyncClient() as client:
                response = await client.get(video_url)
                response.raise_for_status()
                video_data = response.content

            # Generate S3 key
            s3_key = f"videos/{video.libber_id}/{video.session_id}/{video.id}.mp4"

            # Upload to S3
            self.s3_client.upload_file_data(
                file_data=video_data,
                key=s3_key,
                content_type="video/mp4",
            )

            # Generate CDN URL
            cdn_url = self.s3_client.get_cloudfront_url(s3_key)

            # Update video record
            video.mark_completed(
                s3_key=s3_key,
                cdn_url=cdn_url,
                duration_seconds=int(metadata.get("duration", 5)),
                file_size_bytes=len(video_data),
            )

            db.commit()

            logger.info(
                f"Stored video {video.id} in S3: {s3_key}, CDN: {cdn_url}"
            )

        except Exception as e:
            logger.error(f"Failed to store video {video.id}: {str(e)}")
            video.mark_failed(f"Failed to store video: {str(e)}")
            db.commit()
            raise

    def get_video(
        self,
        db: Session,
        video_id: UUID,
    ) -> Optional[Video]:
        """
        Get video by ID.

        Args:
            db: Database session
            video_id: Video ID

        Returns:
            Video model or None
        """
        return db.query(Video).filter(Video.id == video_id).first()

    def get_videos_for_libber(
        self,
        db: Session,
        libber_id: UUID,
        limit: int = 50,
        status: Optional[VideoGenerationStatus] = None,
    ) -> list[Video]:
        """
        Get videos for a specific Libber.

        Args:
            db: Database session
            libber_id: Libber user ID
            limit: Maximum number of videos to return
            status: Optional filter by status

        Returns:
            List of Video models
        """
        query = db.query(Video).filter(Video.libber_id == libber_id)

        if status:
            query = query.filter(Video.status == status)

        return query.order_by(Video.created_at.desc()).limit(limit).all()

    def get_videos_for_session(
        self,
        db: Session,
        session_id: UUID,
    ) -> list[Video]:
        """
        Get all videos for a learning session.

        Args:
            db: Database session
            session_id: Learning session ID

        Returns:
            List of Video models
        """
        return (
            db.query(Video)
            .filter(Video.session_id == session_id)
            .order_by(Video.created_at.asc())
            .all()
        )

    async def retry_failed_video(
        self,
        db: Session,
        video_id: UUID,
    ) -> Video:
        """
        Retry a failed video generation.

        Args:
            db: Database session
            video_id: Video ID

        Returns:
            Updated video model

        Raises:
            ValueError: If video cannot be retried
        """
        video = self.get_video(db, video_id)
        if not video:
            raise ValueError(f"Video {video_id} not found")

        if not video.can_retry():
            raise ValueError(
                f"Video {video_id} cannot be retried (status: {video.status}, retries: {video.retry_count})"
            )

        # Reset video to pending state
        video.status = VideoGenerationStatus.PENDING
        video.error_message = None
        video.runway_task_id = None

        db.commit()

        # Start generation again
        return await self.start_video_generation(db, video_id)
