"""
Runway Gen-3 Video Generation Client
Handles AI-generated cartoon video creation for Libber word submissions.
"""
import logging
import os
from typing import Dict, Optional
import httpx

logger = logging.getLogger(__name__)


class RunwayClient:
    """
    Client for Runway Gen-3 API.

    Provides AI video generation services for creating personalized cartoon videos
    based on Libber word submissions.
    """

    def __init__(self, api_key: Optional[str] = None):
        """
        Initialize Runway client.

        Args:
            api_key: Runway API key (reads from env if not provided)

        Raises:
            ValueError: If API key not provided or found in environment
        """
        self.api_key = api_key or os.getenv("RUNWAY_API_KEY")
        if not self.api_key:
            raise ValueError(
                "Runway API key not found. Set RUNWAY_API_KEY environment variable."
            )

        self.base_url = "https://api.runwayml.com/v1"
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    async def generate_video(
        self,
        prompt: str,
        duration: int = 5,
        style: str = "cartoon",
        aspect_ratio: str = "16:9",
    ) -> str:
        """
        Generate a video using Runway Gen-3 API.

        Args:
            prompt: Text description of the video to generate
            duration: Video duration in seconds (default: 5)
            style: Video style preset (default: "cartoon")
            aspect_ratio: Video aspect ratio (default: "16:9")

        Returns:
            task_id: Runway task ID for tracking video generation

        Raises:
            Exception: If video generation request fails
        """
        url = f"{self.base_url}/generations"
        payload = {
            "prompt": prompt,
            "model": "gen3a_turbo",  # Runway Gen-3 Turbo for faster generation
            "duration": duration,
            "aspect_ratio": aspect_ratio,
            "style_preset": style,
            "seed": None,  # Random seed for variety
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    url,
                    headers=self.headers,
                    json=payload,
                )
                response.raise_for_status()

            result = response.json()

            # Extract task ID from response
            if result and "id" in result:
                task_id = result["id"]
                logger.info(f"Runway video generation started: task_id={task_id}")
                return task_id
            else:
                raise ValueError("No task ID in Runway API response")

        except httpx.HTTPStatusError as e:
            logger.error(f"Runway API error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"Runway video generation failed: {e.response.text}")
        except Exception as e:
            logger.error(f"Runway client error: {str(e)}")
            raise

    async def get_video_status(self, task_id: str) -> Dict:
        """
        Get the status of a video generation task.

        Args:
            task_id: Runway task ID

        Returns:
            Status information:
            {
                "status": "pending" | "processing" | "completed" | "failed",
                "progress": 0-100,  # Progress percentage
                "video_url": str,  # Present if completed
                "error": str,  # Present if failed
                "metadata": {  # Additional info if completed
                    "duration": float,  # Video duration in seconds
                    "format": str,  # Video format (e.g., "mp4")
                    "resolution": str,  # Video resolution (e.g., "1920x1080")
                }
            }

        Raises:
            Exception: If status check fails
        """
        url = f"{self.base_url}/generations/{task_id}"

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.get(
                    url,
                    headers=self.headers,
                )
                response.raise_for_status()

            result = response.json()

            # Parse Runway response
            status_mapping = {
                "PENDING": "pending",
                "PROCESSING": "processing",
                "SUCCEEDED": "completed",
                "FAILED": "failed",
                "CANCELLED": "failed",
            }

            runway_status = result.get("status", "PENDING")
            status = status_mapping.get(runway_status, "pending")

            response_data = {
                "status": status,
                "progress": result.get("progress", 0),
            }

            # Add video URL if completed
            if status == "completed" and "output" in result:
                output = result["output"]
                if isinstance(output, list) and len(output) > 0:
                    response_data["video_url"] = output[0]
                elif isinstance(output, str):
                    response_data["video_url"] = output

                # Add metadata if available
                if "metadata" in result:
                    response_data["metadata"] = {
                        "duration": result["metadata"].get("duration", 5.0),
                        "format": result["metadata"].get("format", "mp4"),
                        "resolution": result["metadata"].get("resolution", "1920x1080"),
                    }

            # Add error message if failed
            if status == "failed" and "error" in result:
                response_data["error"] = result["error"]

            logger.info(f"Runway task {task_id} status: {status}")
            return response_data

        except httpx.HTTPStatusError as e:
            logger.error(f"Runway API error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"Runway status check failed: {e.response.text}")
        except Exception as e:
            logger.error(f"Runway client error: {str(e)}")
            raise

    async def cancel_generation(self, task_id: str) -> bool:
        """
        Cancel a video generation task.

        Args:
            task_id: Runway task ID

        Returns:
            True if cancellation successful

        Raises:
            Exception: If cancellation fails
        """
        url = f"{self.base_url}/generations/{task_id}/cancel"

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    url,
                    headers=self.headers,
                )
                response.raise_for_status()

            logger.info(f"Runway task {task_id} cancelled")
            return True

        except httpx.HTTPStatusError as e:
            logger.error(f"Runway API error: {e.response.status_code} - {e.response.text}")
            raise Exception(f"Runway cancellation failed: {e.response.text}")
        except Exception as e:
            logger.error(f"Runway client error: {str(e)}")
            raise

    async def estimate_generation_time(self, duration: int = 5) -> int:
        """
        Estimate video generation time in seconds.

        Args:
            duration: Video duration in seconds

        Returns:
            Estimated generation time in seconds
        """
        # Runway Gen-3 Turbo typically takes 1-2 minutes per 5 seconds of video
        # Using conservative estimate of 2 minutes (120 seconds) per 5 seconds
        base_time = 120  # 2 minutes for 5-second video
        estimated_time = int((duration / 5.0) * base_time)

        logger.info(f"Estimated generation time for {duration}s video: {estimated_time}s")
        return estimated_time
