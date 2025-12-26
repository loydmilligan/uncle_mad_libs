"""File upload and storage utilities."""
import logging
import os
import tempfile
from typing import BinaryIO, Optional, Tuple
from uuid import uuid4

from fastapi import UploadFile, HTTPException, status
from PIL import Image

from ..integrations.s3_client import s3_client

logger = logging.getLogger(__name__)

# File size limits (in bytes)
MAX_IMAGE_SIZE = 10 * 1024 * 1024  # 10 MB
MAX_AUDIO_SIZE = 50 * 1024 * 1024  # 50 MB
MAX_VIDEO_SIZE = 500 * 1024 * 1024  # 500 MB

# Allowed file extensions
ALLOWED_IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".gif", ".webp"}
ALLOWED_AUDIO_EXTENSIONS = {".mp3", ".wav", ".m4a", ".ogg"}
ALLOWED_VIDEO_EXTENSIONS = {".mp4", ".webm", ".mov"}

# MIME types
IMAGE_MIME_TYPES = {
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
}
AUDIO_MIME_TYPES = {
    "audio/mpeg",
    "audio/wav",
    "audio/mp4",
    "audio/ogg",
}
VIDEO_MIME_TYPES = {
    "video/mp4",
    "video/webm",
    "video/quicktime",
}


class FileUploadError(Exception):
    """Exception raised for file upload errors."""

    pass


def validate_file_size(file: UploadFile, max_size: int) -> None:
    """
    Validate file size.

    Args:
        file: Uploaded file
        max_size: Maximum allowed size in bytes

    Raises:
        HTTPException: If file size exceeds limit
    """
    # Read file to check size
    file.file.seek(0, os.SEEK_END)
    file_size = file.file.tell()
    file.file.seek(0)

    if file_size > max_size:
        size_mb = max_size / (1024 * 1024)
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail=f"File size exceeds maximum allowed size of {size_mb} MB",
        )


def validate_file_extension(file: UploadFile, allowed_extensions: set) -> None:
    """
    Validate file extension.

    Args:
        file: Uploaded file
        allowed_extensions: Set of allowed file extensions

    Raises:
        HTTPException: If file extension is not allowed
    """
    if not file.filename:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Filename is required",
        )

    file_ext = os.path.splitext(file.filename)[1].lower()
    if file_ext not in allowed_extensions:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File type not allowed. Allowed types: {', '.join(allowed_extensions)}",
        )


def validate_mime_type(file: UploadFile, allowed_mime_types: set) -> None:
    """
    Validate file MIME type.

    Args:
        file: Uploaded file
        allowed_mime_types: Set of allowed MIME types

    Raises:
        HTTPException: If MIME type is not allowed
    """
    if file.content_type not in allowed_mime_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File MIME type not allowed. Allowed types: {', '.join(allowed_mime_types)}",
        )


async def upload_image(
    file: UploadFile,
    folder: str = "images",
    resize: Optional[Tuple[int, int]] = None,
    metadata: Optional[dict] = None,
) -> dict:
    """
    Upload and process an image file.

    Args:
        file: Uploaded image file
        folder: S3 folder to store the image
        resize: Optional tuple (width, height) to resize the image
        metadata: Additional metadata to store

    Returns:
        dict with s3_key and public_url

    Raises:
        HTTPException: If validation fails or upload errors
    """
    try:
        # Validate file
        validate_file_extension(file, ALLOWED_IMAGE_EXTENSIONS)
        validate_mime_type(file, IMAGE_MIME_TYPES)
        validate_file_size(file, MAX_IMAGE_SIZE)

        # Process image if resize is requested
        if resize:
            # Save uploaded file to temporary location
            with tempfile.NamedTemporaryFile(delete=False, suffix=".tmp") as temp_file:
                content = await file.read()
                temp_file.write(content)
                temp_path = temp_file.name

            try:
                # Resize image
                img = Image.open(temp_path)
                img.thumbnail(resize, Image.Resampling.LANCZOS)

                # Save resized image
                resized_path = temp_path + "_resized"
                img.save(resized_path, format=img.format or "JPEG")

                # Upload resized image
                s3_key = s3_client.upload_from_path(
                    resized_path,
                    folder=folder,
                    content_type=file.content_type,
                    metadata=metadata,
                )

                # Clean up
                os.unlink(temp_path)
                os.unlink(resized_path)
            except Exception as e:
                # Clean up on error
                if os.path.exists(temp_path):
                    os.unlink(temp_path)
                raise
        else:
            # Upload original image
            file.file.seek(0)
            s3_key = s3_client.upload_file(
                file.file,
                file.filename,
                folder=folder,
                content_type=file.content_type,
                metadata=metadata,
            )

        public_url = s3_client.get_public_url(s3_key)

        logger.info(f"Successfully uploaded image: {s3_key}")
        return {"s3_key": s3_key, "url": public_url}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading image: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload image: {str(e)}",
        )


async def upload_audio(
    file: UploadFile,
    folder: str = "audio",
    metadata: Optional[dict] = None,
) -> dict:
    """
    Upload an audio file.

    Args:
        file: Uploaded audio file
        folder: S3 folder to store the audio
        metadata: Additional metadata to store

    Returns:
        dict with s3_key and public_url

    Raises:
        HTTPException: If validation fails or upload errors
    """
    try:
        # Validate file
        validate_file_extension(file, ALLOWED_AUDIO_EXTENSIONS)
        validate_mime_type(file, AUDIO_MIME_TYPES)
        validate_file_size(file, MAX_AUDIO_SIZE)

        # Upload audio file
        file.file.seek(0)
        s3_key = s3_client.upload_file(
            file.file,
            file.filename,
            folder=folder,
            content_type=file.content_type,
            metadata=metadata,
        )

        public_url = s3_client.get_public_url(s3_key)

        logger.info(f"Successfully uploaded audio: {s3_key}")
        return {"s3_key": s3_key, "url": public_url}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading audio: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload audio: {str(e)}",
        )


async def upload_video(
    file: UploadFile,
    folder: str = "videos",
    metadata: Optional[dict] = None,
) -> dict:
    """
    Upload a video file.

    Args:
        file: Uploaded video file
        folder: S3 folder to store the video
        metadata: Additional metadata to store

    Returns:
        dict with s3_key and public_url

    Raises:
        HTTPException: If validation fails or upload errors
    """
    try:
        # Validate file
        validate_file_extension(file, ALLOWED_VIDEO_EXTENSIONS)
        validate_mime_type(file, VIDEO_MIME_TYPES)
        validate_file_size(file, MAX_VIDEO_SIZE)

        # Upload video file
        file.file.seek(0)
        s3_key = s3_client.upload_file(
            file.file,
            file.filename,
            folder=folder,
            content_type=file.content_type,
            metadata=metadata,
        )

        public_url = s3_client.get_public_url(s3_key)

        logger.info(f"Successfully uploaded video: {s3_key}")
        return {"s3_key": s3_key, "url": public_url}

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error uploading video: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to upload video: {str(e)}",
        )


async def delete_media_file(s3_key: str) -> bool:
    """
    Delete a media file from S3.

    Args:
        s3_key: S3 key of the file to delete

    Returns:
        True if successful, False otherwise
    """
    try:
        result = s3_client.delete_file(s3_key)
        if result:
            logger.info(f"Successfully deleted media file: {s3_key}")
        else:
            logger.warning(f"Failed to delete media file: {s3_key}")
        return result
    except Exception as e:
        logger.error(f"Error deleting media file: {e}", exc_info=True)
        return False


def get_media_url(s3_key: str, presigned: bool = False, expiration: int = 3600) -> str:
    """
    Get URL for a media file.

    Args:
        s3_key: S3 key of the file
        presigned: Whether to generate a presigned URL
        expiration: URL expiration time in seconds (for presigned URLs)

    Returns:
        Media URL
    """
    if presigned:
        return s3_client.get_presigned_url(s3_key, expiration=expiration)
    else:
        return s3_client.get_public_url(s3_key)
