"""
CloudFront CDN Client
Handles CDN distribution and invalidation for media files.
"""
import logging
from typing import List, Optional

import boto3
from botocore.exceptions import ClientError, BotoCoreError

from ..config import settings

logger = logging.getLogger(__name__)


class CDNClient:
    """
    Client for AWS CloudFront CDN operations.

    Provides CDN URL generation and cache invalidation for media files.
    """

    def __init__(self):
        """Initialize CloudFront client with AWS credentials."""
        self.cloudfront_client = boto3.client(
            "cloudfront",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
        )
        self.cloudfront_domain = settings.CLOUDFRONT_DOMAIN
        self.distribution_id = getattr(settings, "CLOUDFRONT_DISTRIBUTION_ID", None)

    def get_cdn_url(self, s3_key: str) -> str:
        """
        Get CloudFront CDN URL for an S3 object.

        Args:
            s3_key: S3 key of the file

        Returns:
            CloudFront URL if configured, otherwise S3 URL
        """
        if self.cloudfront_domain:
            # Remove leading slash if present
            clean_key = s3_key.lstrip("/")
            return f"https://{self.cloudfront_domain}/{clean_key}"
        else:
            # Fallback to direct S3 URL
            bucket_name = settings.S3_BUCKET_NAME
            region = settings.AWS_REGION
            return f"https://{bucket_name}.s3.{region}.amazonaws.com/{s3_key}"

    def invalidate_cache(self, paths: List[str]) -> Optional[str]:
        """
        Invalidate CloudFront cache for specific paths.

        Use this when content is updated and you need to force CDN refresh.

        Args:
            paths: List of paths to invalidate (e.g., ["/videos/123.mp4", "/images/*"])

        Returns:
            Invalidation ID if successful, None otherwise

        Raises:
            Exception: If invalidation fails
        """
        if not self.distribution_id:
            logger.warning(
                "CloudFront distribution ID not configured, skipping cache invalidation"
            )
            return None

        try:
            # Ensure paths start with /
            clean_paths = [
                f"/{path.lstrip('/')}" if not path.startswith("/") else path
                for path in paths
            ]

            # Create invalidation
            import time

            caller_reference = f"uncle-mad-libs-{int(time.time())}"

            response = self.cloudfront_client.create_invalidation(
                DistributionId=self.distribution_id,
                InvalidationBatch={
                    "Paths": {
                        "Quantity": len(clean_paths),
                        "Items": clean_paths,
                    },
                    "CallerReference": caller_reference,
                },
            )

            invalidation_id = response["Invalidation"]["Id"]
            logger.info(
                f"Created CloudFront cache invalidation {invalidation_id} for {len(paths)} paths"
            )

            return invalidation_id

        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error creating CloudFront invalidation: {e}", exc_info=True)
            raise Exception(f"Failed to invalidate CloudFront cache: {str(e)}")

    def get_invalidation_status(self, invalidation_id: str) -> Optional[str]:
        """
        Get status of a CloudFront cache invalidation.

        Args:
            invalidation_id: ID of the invalidation to check

        Returns:
            Status string ("InProgress" or "Completed") or None if error
        """
        if not self.distribution_id:
            return None

        try:
            response = self.cloudfront_client.get_invalidation(
                DistributionId=self.distribution_id,
                Id=invalidation_id,
            )

            status = response["Invalidation"]["Status"]
            logger.info(f"CloudFront invalidation {invalidation_id} status: {status}")

            return status

        except (ClientError, BotoCoreError) as e:
            logger.error(
                f"Error getting CloudFront invalidation status: {e}", exc_info=True
            )
            return None

    def invalidate_video(self, video_s3_key: str) -> Optional[str]:
        """
        Invalidate cache for a single video file.

        Convenience method for invalidating a single video.

        Args:
            video_s3_key: S3 key of the video file

        Returns:
            Invalidation ID if successful, None otherwise
        """
        # Invalidate the specific file and any HLS manifests if applicable
        paths = [f"/{video_s3_key}"]

        # If it's a video, also invalidate potential thumbnail
        if video_s3_key.endswith((".mp4", ".webm", ".mov")):
            thumbnail_key = video_s3_key.rsplit(".", 1)[0] + ".jpg"
            paths.append(f"/{thumbnail_key}")

        return self.invalidate_cache(paths)

    def generate_signed_url(
        self,
        s3_key: str,
        expiration: int = 3600,
    ) -> str:
        """
        Generate a signed CloudFront URL for private content.

        Note: Requires CloudFront distribution to be configured with
        trusted key groups or signers.

        Args:
            s3_key: S3 key of the file
            expiration: URL expiration time in seconds (default: 1 hour)

        Returns:
            Signed CloudFront URL

        Raises:
            NotImplementedError: CloudFront signed URLs require additional setup
        """
        # CloudFront signed URLs require:
        # 1. Private key for signing
        # 2. Key pair ID
        # 3. Trusted key groups configured in distribution
        #
        # For MVP, we're using public CloudFront URLs
        # This method is a placeholder for future implementation

        raise NotImplementedError(
            "CloudFront signed URLs not yet implemented. "
            "Use S3 presigned URLs or public CloudFront URLs for now."
        )

    def get_distribution_info(self) -> Optional[dict]:
        """
        Get information about the CloudFront distribution.

        Returns:
            Distribution info dict or None if not configured
        """
        if not self.distribution_id:
            return None

        try:
            response = self.cloudfront_client.get_distribution(
                Id=self.distribution_id
            )

            distribution = response["Distribution"]
            config = distribution["DistributionConfig"]

            return {
                "id": distribution["Id"],
                "domain_name": distribution["DomainName"],
                "status": distribution["Status"],
                "enabled": config["Enabled"],
                "comment": config.get("Comment", ""),
                "default_cache_behavior": {
                    "ttl": config["DefaultCacheBehavior"].get("DefaultTTL", 86400),
                    "compress": config["DefaultCacheBehavior"].get("Compress", False),
                },
            }

        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error getting distribution info: {e}", exc_info=True)
            return None
