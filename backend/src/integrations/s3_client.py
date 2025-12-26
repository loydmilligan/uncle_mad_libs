"""AWS S3 client for media storage."""
import logging
import mimetypes
from datetime import datetime, timedelta
from typing import BinaryIO, Optional
from uuid import uuid4

import boto3
from botocore.exceptions import ClientError, BotoCoreError

from ..config import settings

logger = logging.getLogger(__name__)


class S3Client:
    """AWS S3 client for uploading and managing media files."""

    def __init__(self):
        """Initialize S3 client with AWS credentials."""
        self.s3_client = boto3.client(
            "s3",
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
        )
        self.bucket_name = settings.S3_BUCKET_NAME
        self.cloudfront_domain = settings.CLOUDFRONT_DOMAIN

    def upload_file(
        self,
        file: BinaryIO,
        file_name: str,
        folder: str = "uploads",
        content_type: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> str:
        """
        Upload a file to S3.

        Args:
            file: File object to upload
            file_name: Original file name
            folder: S3 folder/prefix (e.g., 'videos', 'audio', 'images')
            content_type: MIME type of the file
            metadata: Additional metadata to store with the file

        Returns:
            S3 key of the uploaded file

        Raises:
            Exception: If upload fails
        """
        try:
            # Generate unique file key
            file_extension = file_name.rsplit(".", 1)[-1] if "." in file_name else ""
            unique_id = str(uuid4())
            timestamp = datetime.utcnow().strftime("%Y%m%d")
            s3_key = f"{folder}/{timestamp}/{unique_id}"
            if file_extension:
                s3_key += f".{file_extension}"

            # Determine content type
            if content_type is None:
                content_type, _ = mimetypes.guess_type(file_name)
                if content_type is None:
                    content_type = "application/octet-stream"

            # Prepare upload arguments
            extra_args = {
                "ContentType": content_type,
            }

            # Add metadata if provided
            if metadata:
                extra_args["Metadata"] = {
                    k: str(v) for k, v in metadata.items()
                }

            # Upload file
            self.s3_client.upload_fileobj(
                file,
                self.bucket_name,
                s3_key,
                ExtraArgs=extra_args,
            )

            logger.info(f"Successfully uploaded file to S3: {s3_key}")
            return s3_key

        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error uploading file to S3: {e}", exc_info=True)
            raise Exception(f"Failed to upload file to S3: {str(e)}")

    def upload_from_path(
        self,
        file_path: str,
        folder: str = "uploads",
        content_type: Optional[str] = None,
        metadata: Optional[dict] = None,
    ) -> str:
        """
        Upload a file from local path to S3.

        Args:
            file_path: Path to the file to upload
            folder: S3 folder/prefix
            content_type: MIME type of the file
            metadata: Additional metadata

        Returns:
            S3 key of the uploaded file
        """
        try:
            with open(file_path, "rb") as file:
                file_name = file_path.rsplit("/", 1)[-1]
                return self.upload_file(file, file_name, folder, content_type, metadata)
        except FileNotFoundError:
            logger.error(f"File not found: {file_path}")
            raise Exception(f"File not found: {file_path}")

    def get_public_url(self, s3_key: str) -> str:
        """
        Get public URL for an S3 object via CloudFront.

        Args:
            s3_key: S3 key of the file

        Returns:
            Public URL (CloudFront URL if configured, otherwise S3 URL)
        """
        if self.cloudfront_domain:
            return f"https://{self.cloudfront_domain}/{s3_key}"
        else:
            return f"https://{self.bucket_name}.s3.{settings.AWS_REGION}.amazonaws.com/{s3_key}"

    def get_cloudfront_url(self, s3_key: str) -> str:
        """
        Get CloudFront CDN URL for an S3 object.

        Alias for get_public_url() for clarity.

        Args:
            s3_key: S3 key of the file

        Returns:
            CloudFront URL if configured, otherwise S3 URL
        """
        return self.get_public_url(s3_key)

    def upload_file_data(
        self,
        file_data: bytes,
        key: str,
        content_type: str,
        metadata: Optional[dict] = None,
    ) -> str:
        """
        Upload file data (bytes) to S3 with a specific key.

        Used when you already have the full S3 key path.

        Args:
            file_data: File data as bytes
            key: Complete S3 key path (e.g., "videos/user123/session456/video.mp4")
            content_type: MIME type of the file
            metadata: Additional metadata to store with the file

        Returns:
            S3 key of the uploaded file (same as input key)

        Raises:
            Exception: If upload fails
        """
        try:
            # Prepare upload arguments
            extra_args = {
                "ContentType": content_type,
            }

            # Add metadata if provided
            if metadata:
                extra_args["Metadata"] = {
                    k: str(v) for k, v in metadata.items()
                }

            # Upload file data
            import io
            file_obj = io.BytesIO(file_data)

            self.s3_client.upload_fileobj(
                file_obj,
                self.bucket_name,
                key,
                ExtraArgs=extra_args,
            )

            logger.info(f"Successfully uploaded {len(file_data)} bytes to S3: {key}")
            return key

        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error uploading file data to S3: {e}", exc_info=True)
            raise Exception(f"Failed to upload file data to S3: {str(e)}")

    def get_presigned_url(
        self,
        s3_key: str,
        expiration: int = 3600,
        http_method: str = "GET",
    ) -> str:
        """
        Generate a presigned URL for temporary access to a private S3 object.

        Args:
            s3_key: S3 key of the file
            expiration: URL expiration time in seconds (default: 1 hour)
            http_method: HTTP method (GET for download, PUT for upload)

        Returns:
            Presigned URL
        """
        try:
            operation = "get_object" if http_method == "GET" else "put_object"
            url = self.s3_client.generate_presigned_url(
                operation,
                Params={"Bucket": self.bucket_name, "Key": s3_key},
                ExpiresIn=expiration,
            )
            return url
        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error generating presigned URL: {e}", exc_info=True)
            raise Exception(f"Failed to generate presigned URL: {str(e)}")

    def delete_file(self, s3_key: str) -> bool:
        """
        Delete a file from S3.

        Args:
            s3_key: S3 key of the file to delete

        Returns:
            True if successful, False otherwise
        """
        try:
            self.s3_client.delete_object(Bucket=self.bucket_name, Key=s3_key)
            logger.info(f"Successfully deleted file from S3: {s3_key}")
            return True
        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error deleting file from S3: {e}", exc_info=True)
            return False

    def file_exists(self, s3_key: str) -> bool:
        """
        Check if a file exists in S3.

        Args:
            s3_key: S3 key of the file

        Returns:
            True if file exists, False otherwise
        """
        try:
            self.s3_client.head_object(Bucket=self.bucket_name, Key=s3_key)
            return True
        except ClientError as e:
            if e.response["Error"]["Code"] == "404":
                return False
            logger.error(f"Error checking file existence: {e}", exc_info=True)
            return False

    def get_file_metadata(self, s3_key: str) -> Optional[dict]:
        """
        Get metadata for a file in S3.

        Args:
            s3_key: S3 key of the file

        Returns:
            Dictionary with file metadata or None if file doesn't exist
        """
        try:
            response = self.s3_client.head_object(Bucket=self.bucket_name, Key=s3_key)
            return {
                "content_type": response.get("ContentType"),
                "content_length": response.get("ContentLength"),
                "last_modified": response.get("LastModified"),
                "metadata": response.get("Metadata", {}),
            }
        except ClientError as e:
            if e.response["Error"]["Code"] == "404":
                logger.warning(f"File not found in S3: {s3_key}")
            else:
                logger.error(f"Error getting file metadata: {e}", exc_info=True)
            return None

    def copy_file(self, source_key: str, destination_key: str) -> bool:
        """
        Copy a file within S3.

        Args:
            source_key: S3 key of the source file
            destination_key: S3 key for the destination

        Returns:
            True if successful, False otherwise
        """
        try:
            copy_source = {"Bucket": self.bucket_name, "Key": source_key}
            self.s3_client.copy_object(
                CopySource=copy_source,
                Bucket=self.bucket_name,
                Key=destination_key,
            )
            logger.info(f"Successfully copied file from {source_key} to {destination_key}")
            return True
        except (ClientError, BotoCoreError) as e:
            logger.error(f"Error copying file in S3: {e}", exc_info=True)
            return False


# Global S3 client instance
s3_client = S3Client()
