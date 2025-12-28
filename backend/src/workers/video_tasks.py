"""Video generation background tasks."""
import logging
from typing import Optional
from uuid import UUID

from celery import Task
from sqlalchemy.orm import Session

from .celery_app import celery_app
from ..database import SessionLocal
from ..models import Video
from ..models.enums import VideoGenerationStatus
from ..services.video_service import VideoService

logger = logging.getLogger(__name__)


class VideoTask(Task):
    """Base task class for video operations with database session management."""

    _session: Optional[Session] = None
    _video_service: Optional[VideoService] = None

    @property
    def session(self) -> Session:
        """Get database session for this task."""
        if self._session is None:
            self._session = SessionLocal()
        return self._session

    @property
    def video_service(self) -> VideoService:
        """Get video service for this task."""
        if self._video_service is None:
            self._video_service = VideoService()
        return self._video_service

    def after_return(self, *args, **kwargs):
        """Clean up resources after task completion."""
        if self._session is not None:
            self._session.close()
            self._session = None


@celery_app.task(
    bind=True,
    base=VideoTask,
    name="uncle_mad_libs.workers.video_tasks.generate_video_for_submission",
    max_retries=3,
    time_limit=600,  # 10 minute time limit
)
def generate_video_for_submission(self, video_id: str):
    """
    Generate AI video for a word submission.

    This task orchestrates the complete video generation workflow:
    1. Start video generation with Runway Gen-3
    2. Poll for completion
    3. Download and store in S3
    4. Update database with CDN URL

    Args:
        video_id: UUID of the Video record (as string)

    Returns:
        dict with generation result

    Raises:
        Exception: If generation fails after max retries
    """
    video_uuid = UUID(video_id)

    try:
        logger.info(f"Starting video generation task for video {video_id}")

        # Check if video exists and is pending
        video = self.video_service.get_video(self.session, video_uuid)
        if not video:
            raise ValueError(f"Video {video_id} not found")

        if video.status != VideoGenerationStatus.PENDING:
            logger.warning(
                f"Video {video_id} is {video.status}, expected PENDING. Skipping."
            )
            return {"status": "skipped", "reason": f"Video is {video.status}"}

        # Start video generation
        import asyncio

        video = asyncio.run(
            self.video_service.start_video_generation(self.session, video_uuid)
        )

        logger.info(
            f"Video generation started for {video_id}, Runway task: {video.runway_task_id}"
        )

        # Queue status polling task
        poll_video_generation_status.apply_async(
            args=[video_id],
            countdown=30,  # Poll after 30 seconds
        )

        return {
            "status": "started",
            "video_id": video_id,
            "runway_task_id": video.runway_task_id,
        }

    except Exception as exc:
        logger.error(
            f"Error in video generation task for {video_id}: {exc}", exc_info=True
        )

        # Mark video as failed in database
        try:
            video = self.video_service.get_video(self.session, video_uuid)
            if video and video.status == VideoGenerationStatus.PROCESSING:
                video.mark_failed(f"Task error: {str(exc)}")
                self.session.commit()
        except Exception as db_exc:
            logger.error(f"Failed to mark video as failed: {db_exc}")

        # Retry task
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(
    bind=True,
    base=VideoTask,
    name="uncle_mad_libs.workers.video_tasks.poll_video_generation_status",
    max_retries=20,  # Poll up to 20 times (10 minutes with 30s intervals)
    time_limit=60,
)
def poll_video_generation_status(self, video_id: str):
    """
    Poll Runway Gen-3 for video generation status.

    Checks status and either:
    - Continues polling if still processing
    - Downloads and stores if completed
    - Marks as failed if error occurred

    Args:
        video_id: UUID of the Video record (as string)

    Returns:
        dict with polling result

    Raises:
        Exception: If polling fails after max retries
    """
    video_uuid = UUID(video_id)

    try:
        logger.info(f"Polling video generation status for {video_id}")

        # Check video status with Runway
        import asyncio

        video = asyncio.run(
            self.video_service.check_video_status(self.session, video_uuid)
        )

        if video.status == VideoGenerationStatus.COMPLETED:
            logger.info(f"Video {video_id} generation completed successfully")

            # Send notification to Libber
            send_video_ready_notification.apply_async(
                args=[video_id],
            )

            return {
                "status": "completed",
                "video_id": video_id,
                "cdn_url": video.cdn_url,
            }

        elif video.status == VideoGenerationStatus.FAILED:
            logger.error(f"Video {video_id} generation failed: {video.error_message}")

            # Try to retry if possible
            if video.can_retry():
                logger.info(f"Retrying failed video {video_id}")
                retry_failed_video_generation.apply_async(
                    args=[video_id],
                    countdown=300,  # Wait 5 minutes before retry
                )

            return {
                "status": "failed",
                "video_id": video_id,
                "error": video.error_message,
            }

        elif video.status == VideoGenerationStatus.PROCESSING:
            # Still processing, continue polling
            logger.info(
                f"Video {video_id} still processing, retry {self.request.retries + 1}/20"
            )

            # Queue another poll
            raise self.retry(countdown=30)  # Poll again in 30 seconds

        else:
            # Unknown status
            logger.warning(f"Video {video_id} has unexpected status: {video.status}")
            return {"status": "unknown", "video_id": video_id}

    except Exception as exc:
        logger.error(
            f"Error polling video status for {video_id}: {exc}", exc_info=True
        )

        # Retry polling
        if self.request.retries < self.max_retries:
            raise self.retry(exc=exc, countdown=30)
        else:
            # Max retries exceeded, mark as failed
            try:
                video = self.video_service.get_video(self.session, video_uuid)
                if video and video.status == VideoGenerationStatus.PROCESSING:
                    video.mark_failed(f"Polling timeout: {str(exc)}")
                    self.session.commit()
            except Exception as db_exc:
                logger.error(f"Failed to mark video as failed: {db_exc}")

            raise


@celery_app.task(
    bind=True,
    base=VideoTask,
    name="uncle_mad_libs.workers.video_tasks.retry_failed_video_generation",
    max_retries=1,
)
def retry_failed_video_generation(self, video_id: str):
    """
    Retry a failed video generation.

    Args:
        video_id: UUID of the Video record (as string)

    Returns:
        dict with retry result
    """
    video_uuid = UUID(video_id)

    try:
        logger.info(f"Retrying failed video generation for {video_id}")

        import asyncio

        video = asyncio.run(
            self.video_service.retry_failed_video(self.session, video_uuid)
        )

        # Start the generation task again
        generate_video_for_submission.apply_async(args=[video_id])

        return {
            "status": "retrying",
            "video_id": video_id,
            "retry_count": video.retry_count,
        }

    except Exception as exc:
        logger.error(f"Error retrying video {video_id}: {exc}", exc_info=True)
        raise


@celery_app.task(
    bind=True,
    base=VideoTask,
    name="uncle_mad_libs.workers.video_tasks.generate_video_for_custom_word",
    max_retries=3,
    time_limit=600,  # 10 minute time limit
)
def generate_video_for_custom_word(self, video_id: str):
    """
    Generate AI video for Uncle Mat's custom word.

    This task is similar to generate_video_for_submission but handles
    custom words created by Uncle Mat (not from Libber submissions).

    Args:
        video_id: UUID of the Video record (as string)

    Returns:
        dict with generation result

    Raises:
        Exception: If generation fails after max retries
    """
    video_uuid = UUID(video_id)

    try:
        logger.info(f"Starting custom word video generation task for video {video_id}")

        # Check if video exists and is pending
        video = self.video_service.get_video(self.session, video_uuid)
        if not video:
            raise ValueError(f"Video {video_id} not found")

        if video.status != VideoGenerationStatus.PENDING:
            logger.warning(
                f"Video {video_id} is {video.status}, expected PENDING. Skipping."
            )
            return {"status": "skipped", "reason": f"Video is {video.status}"}

        # Start video generation
        import asyncio

        video = asyncio.run(
            self.video_service.start_video_generation(self.session, video_uuid)
        )

        logger.info(
            f"Custom word video generation started for {video_id}, Runway task: {video.runway_task_id}"
        )

        # Queue status polling task (reuses same polling task)
        poll_video_generation_status.apply_async(
            args=[video_id],
            countdown=30,  # Poll after 30 seconds
        )

        return {
            "status": "started",
            "video_id": video_id,
            "runway_task_id": video.runway_task_id,
        }

    except Exception as exc:
        logger.error(
            f"Error in custom word video generation task for {video_id}: {exc}", exc_info=True
        )

        # Mark video as failed in database
        try:
            video = self.video_service.get_video(self.session, video_uuid)
            if video and video.status == VideoGenerationStatus.PROCESSING:
                video.mark_failed(f"Task error: {str(exc)}")
                self.session.commit()
        except Exception as db_exc:
            logger.error(f"Failed to mark video as failed: {db_exc}")

        # Retry task
        raise self.retry(exc=exc, countdown=60)


@celery_app.task(
    name="uncle_mad_libs.workers.video_tasks.send_video_ready_notification",
    max_retries=3,
)
def send_video_ready_notification(video_id: str):
    """
    Send notification to Libber when video is ready.

    Args:
        video_id: UUID of the Video record (as string)

    Returns:
        dict with notification result
    """
    from ..services.notification_stub import NotificationStub

    db = SessionLocal()
    video_service = VideoService()

    try:
        logger.info(f"Sending video ready notification for {video_id}")

        # Get video details
        video = video_service.get_video(db, UUID(video_id))
        if not video:
            raise ValueError(f"Video {video_id} not found")

        # Get submission to find story title
        story_title = "your story"
        if video.word_submission_id:
            from ..models import WordSubmission

            submission = (
                db.query(WordSubmission)
                .filter(WordSubmission.id == video.word_submission_id)
                .first()
            )
            if submission and submission.blank:
                # Get madlib title if available
                from ..models import MadLib

                madlib = (
                    db.query(MadLib)
                    .filter(MadLib.id == submission.blank.madlib_id)
                    .first()
                )
                if madlib:
                    story_title = madlib.title

        # Send notification using notification stub
        import asyncio

        asyncio.run(
            NotificationStub.notify_libber_video_ready(
                libber_id=video.libber_id,
                video_id=UUID(video_id),
                story_title=story_title,
            )
        )

        logger.info(f"Video ready notification sent for {video_id}")

        return {
            "status": "sent",
            "video_id": video_id,
        }

    except Exception as exc:
        logger.error(
            f"Error sending video ready notification for {video_id}: {exc}",
            exc_info=True,
        )
        raise
    finally:
        db.close()
