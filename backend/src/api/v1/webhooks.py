"""Webhook endpoints for external service callbacks."""
import logging
from typing import Dict
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, Header, Request
from sqlalchemy.orm import Session

from ...database import get_db
from ...models import Video
from ...models.enums import VideoGenerationStatus
from ...services.video_service import VideoService
from ...config import settings

router = APIRouter(tags=["webhooks"])
logger = logging.getLogger(__name__)


@router.post("/webhooks/runway/video-complete")
async def runway_video_complete_webhook(
    request: Request,
    db: Session = Depends(get_db),
    x_runway_signature: str | None = Header(None),
):
    """
    Handle Runway Gen-3 video generation completion webhook.

    Runway sends a webhook when video generation is complete.
    This endpoint processes the callback and updates the video record.

    Webhook payload structure:
    {
        "task_id": "runway_task_id",
        "status": "SUCCEEDED" | "FAILED",
        "output": ["https://...video_url"],
        "error": "error message if failed",
        "metadata": {
            "duration": 5.0,
            "format": "mp4",
            "resolution": "1920x1080"
        }
    }

    Args:
        request: FastAPI request object
        db: Database session
        x_runway_signature: Runway webhook signature header

    Returns:
        Success response

    Raises:
        HTTPException: If webhook validation fails
    """
    try:
        # Get webhook payload
        payload = await request.json()

        # Validate webhook signature (if configured)
        if settings.RUNWAY_WEBHOOK_SECRET:
            if not x_runway_signature:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Missing webhook signature",
                )

            # TODO: Implement signature validation
            # import hmac
            # import hashlib
            # expected_signature = hmac.new(
            #     settings.RUNWAY_WEBHOOK_SECRET.encode(),
            #     request.body,
            #     hashlib.sha256
            # ).hexdigest()
            #
            # if not hmac.compare_digest(x_runway_signature, expected_signature):
            #     raise HTTPException(
            #         status_code=status.HTTP_401_UNAUTHORIZED,
            #         detail="Invalid webhook signature"
            #     )

        # Extract data from payload
        runway_task_id = payload.get("task_id")
        runway_status = payload.get("status")

        if not runway_task_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing task_id in webhook payload",
            )

        # Find video by Runway task ID
        video = (
            db.query(Video)
            .filter(Video.runway_task_id == runway_task_id)
            .first()
        )

        if not video:
            logger.warning(f"No video found for Runway task {runway_task_id}")
            # Return 200 to acknowledge receipt even if not found
            return {"status": "acknowledged", "message": "Video not found"}

        logger.info(
            f"Processing Runway webhook for video {video.id}, status: {runway_status}"
        )

        # Process based on status
        if runway_status == "SUCCEEDED":
            # Video generation completed successfully
            video_url = None
            if "output" in payload:
                output = payload["output"]
                if isinstance(output, list) and len(output) > 0:
                    video_url = output[0]
                elif isinstance(output, str):
                    video_url = output

            if video_url:
                # Download and store video
                video_service = VideoService()

                # Create status data in same format as polling
                status_data = {
                    "status": "completed",
                    "video_url": video_url,
                    "metadata": payload.get("metadata", {}),
                }

                # Store the completed video
                await video_service._store_completed_video(db, video, status_data)

                logger.info(
                    f"Video {video.id} marked as completed via webhook"
                )
            else:
                logger.error(
                    f"No video URL in successful webhook for task {runway_task_id}"
                )
                video.mark_failed("No video URL in webhook response")
                db.commit()

        elif runway_status == "FAILED":
            # Video generation failed
            error_message = payload.get("error", "Unknown error from Runway")
            video.mark_failed(error_message)
            db.commit()

            logger.error(
                f"Video {video.id} failed via webhook: {error_message}"
            )

        else:
            # Unknown status
            logger.warning(
                f"Unknown Runway status in webhook: {runway_status}"
            )

        return {
            "status": "success",
            "video_id": str(video.id),
            "video_status": video.status.value,
        }

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error processing Runway webhook: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process webhook: {str(e)}",
        )


@router.post("/webhooks/test")
async def test_webhook(
    payload: Dict,
    db: Session = Depends(get_db),
):
    """
    Test webhook endpoint for development.

    Accepts any JSON payload and logs it.

    Args:
        payload: Webhook test payload
        db: Database session

    Returns:
        Echo of the payload
    """
    logger.info(f"Test webhook received: {payload}")

    return {
        "status": "received",
        "payload": payload,
        "message": "Test webhook processed successfully",
    }
