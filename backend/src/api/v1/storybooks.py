"""Storybook API endpoints."""
import logging
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from sqlalchemy.orm import Session

from ...database import get_db
from ...middleware.auth import get_current_active_user
from ...middleware.rbac import require_uncle_mat
from ...models.user import User
from ...models.enums import StoryBookStatus
from ...schemas.storybook import (
    StoryBookCreateRequest,
    StoryBookResponse,
    StoryBookAssetResponse,
    TimelineUpdateRequest,
    ImageGenerationRequest,
    ImageGenerationResponse,
    NarrationUploadRequest,
    NarrationGenerateRequest,
    NarrationResponse,
    PublishRequest,
)
from ...services.storybook_service import StoryBookService
from ...services.image_service import ImageService
from ...services.narration_service import NarrationService

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/storybooks", tags=["storybooks"])

# Initialize services
storybook_service = StoryBookService()
image_service = ImageService()
narration_service = NarrationService()


@router.post("/madlibs/{madlib_id}/storybook", response_model=StoryBookResponse, status_code=status.HTTP_201_CREATED)
async def create_storybook(
    madlib_id: UUID,
    storybook_data: StoryBookCreateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Create a new story book from a finalized mad lib.

    This endpoint initializes a story book with the selected final words
    and prepares it for timeline assembly.

    Args:
        madlib_id: The mad lib to create story book from
        storybook_data: Story book creation data (title, description)
        db: Database session
        current_user: Current authenticated Uncle Mat

    Returns:
        Created story book

    Raises:
        HTTPException 404: If mad lib not found
        HTTPException 400: If mad lib not complete or story book already exists
        HTTPException 403: If user doesn't own the mad lib
    """
    try:
        storybook = storybook_service.create_storybook(
            db=db,
            madlib_id=madlib_id,
            uncle_mat_id=current_user.id,
            title=storybook_data.title,
            description=storybook_data.description,
        )

        # Automatically add video assets from final word submissions
        storybook_service.add_video_assets(db, storybook.id)

        # Refresh to get assets
        db.refresh(storybook)

        logger.info(f"Created storybook {storybook.id} for madlib {madlib_id}")

        return storybook

    except ValueError as e:
        if "not found" in str(e):
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=str(e),
            )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.get("/{storybook_id}", response_model=StoryBookResponse)
async def get_storybook(
    storybook_id: UUID,
    include_assets: bool = False,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get a story book by ID.

    Args:
        storybook_id: Story book ID
        include_assets: Whether to include full asset details
        db: Database session
        current_user: Current authenticated user

    Returns:
        Story book details

    Raises:
        HTTPException 404: If story book not found
        HTTPException 403: If user doesn't have access
    """
    storybook = storybook_service.get_storybook(db, storybook_id)

    if not storybook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story book not found",
        )

    # Check access permissions
    # Uncle Mat who created it, or Libbers in the same group
    if not storybook_service.can_access_storybook(db, storybook_id, current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied",
        )

    # Convert to response model
    response_data = StoryBookResponse.model_validate(storybook)

    if include_assets:
        response_data.assets = [
            StoryBookAssetResponse.model_validate(asset)
            for asset in storybook.assets
        ]

    return response_data


@router.put("/{storybook_id}/timeline", response_model=StoryBookResponse)
async def update_timeline(
    storybook_id: UUID,
    timeline_data: TimelineUpdateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Update the story book timeline.

    The timeline defines the sequence and timing of all assets
    (videos and images) in the final story book.

    Args:
        storybook_id: Story book ID
        timeline_data: New timeline data
        db: Database session
        current_user: Current authenticated Uncle Mat

    Returns:
        Updated story book

    Raises:
        HTTPException 404: If story book not found
        HTTPException 403: If user doesn't own the story book
        HTTPException 400: If timeline validation fails
    """
    storybook = storybook_service.get_storybook(db, storybook_id)

    if not storybook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story book not found",
        )

    if storybook.uncle_mat_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the creator can update the timeline",
        )

    try:
        updated_storybook = storybook_service.update_timeline(
            db=db,
            storybook_id=storybook_id,
            timeline=timeline_data.timeline.model_dump(),
        )

        logger.info(f"Updated timeline for storybook {storybook_id}")

        return updated_storybook

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )


@router.post("/{storybook_id}/images", response_model=ImageGenerationResponse)
async def generate_transition_image(
    storybook_id: UUID,
    image_data: ImageGenerationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Generate an AI transition image for the story book.

    Uses DALL-E to create custom illustrations that connect
    story segments or provide visual interest.

    Args:
        storybook_id: Story book ID
        image_data: Image generation parameters
        db: Database session
        current_user: Current authenticated Uncle Mat

    Returns:
        Generated image asset details

    Raises:
        HTTPException 404: If story book not found
        HTTPException 403: If user doesn't own the story book
        HTTPException 500: If image generation fails
    """
    storybook = storybook_service.get_storybook(db, storybook_id)

    if not storybook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story book not found",
        )

    if storybook.uncle_mat_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the creator can add images",
        )

    try:
        # Generate image using DALL-E
        asset = await image_service.generate_transition_image(
            db=db,
            storybook_id=storybook_id,
            prompt=image_data.prompt,
            position=image_data.position,
            style=image_data.style,
        )

        logger.info(f"Generated transition image for storybook {storybook_id}")

        return ImageGenerationResponse(
            asset_id=asset.id,
            asset_url=asset.asset_url,
            thumbnail_url=asset.thumbnail_url,
            position=asset.position,
        )

    except Exception as e:
        logger.error(f"Failed to generate image: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Image generation failed: {str(e)}",
        )


@router.post("/{storybook_id}/narration", response_model=NarrationResponse)
async def upload_or_generate_narration(
    storybook_id: UUID,
    narration_type: str,  # "upload" or "generate"
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
    # For upload
    audio_file: Optional[UploadFile] = File(None),
    upload_data: Optional[NarrationUploadRequest] = None,
    # For generation
    generate_data: Optional[NarrationGenerateRequest] = None,
):
    """
    Upload or generate narration audio for the story book.

    Supports two modes:
    1. Upload: Uncle Mat records and uploads their own voice
    2. Generate: Use TTS (ElevenLabs) to generate narration

    Args:
        storybook_id: Story book ID
        narration_type: "upload" or "generate"
        db: Database session
        current_user: Current authenticated Uncle Mat
        audio_file: Audio file for upload mode
        upload_data: Metadata for uploaded audio
        generate_data: Parameters for TTS generation

    Returns:
        Narration details (URL, duration, type)

    Raises:
        HTTPException 404: If story book not found
        HTTPException 403: If user doesn't own the story book
        HTTPException 400: If invalid parameters
        HTTPException 500: If narration processing fails
    """
    storybook = storybook_service.get_storybook(db, storybook_id)

    if not storybook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story book not found",
        )

    if storybook.uncle_mat_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the creator can add narration",
        )

    try:
        if narration_type == "upload":
            if not audio_file or not upload_data:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Audio file and upload data required for upload mode",
                )

            # Upload and process audio file
            narration_url, duration = await narration_service.upload_narration(
                db=db,
                storybook_id=storybook_id,
                audio_file=audio_file,
                metadata=upload_data.model_dump(),
            )

            narration_type_enum = upload_data.narration_type

        elif narration_type == "generate":
            if not generate_data:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Generate data required for TTS mode",
                )

            # Generate TTS narration
            narration_url, duration = await narration_service.generate_tts_narration(
                db=db,
                storybook_id=storybook_id,
                text=generate_data.text,
                tts_config=generate_data.tts_config.model_dump(),
            )

            narration_type_enum = generate_data.tts_config.service

        else:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="narration_type must be 'upload' or 'generate'",
            )

        # Update story book
        storybook_service.update_narration(
            db=db,
            storybook_id=storybook_id,
            narration_url=narration_url,
            narration_duration=duration,
            narration_type=narration_type_enum,
        )

        logger.info(f"Added {narration_type} narration to storybook {storybook_id}")

        return NarrationResponse(
            narration_url=narration_url,
            narration_duration=duration,
            narration_type=narration_type_enum,
        )

    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Failed to process narration: {e}", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Narration processing failed: {str(e)}",
        )


@router.post("/{storybook_id}/publish", response_model=StoryBookResponse)
async def publish_storybook(
    storybook_id: UUID,
    publish_data: PublishRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uncle_mat),
):
    """
    Publish a completed story book.

    Once published, the story book becomes available for all Libbers
    in the group to view.

    Args:
        storybook_id: Story book ID
        publish_data: Publication confirmation
        db: Database session
        current_user: Current authenticated Uncle Mat

    Returns:
        Published story book

    Raises:
        HTTPException 404: If story book not found
        HTTPException 403: If user doesn't own the story book
        HTTPException 400: If story book not ready for publication
    """
    storybook = storybook_service.get_storybook(db, storybook_id)

    if not storybook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story book not found",
        )

    if storybook.uncle_mat_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the creator can publish the story book",
        )

    if not publish_data.confirm:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Publication confirmation required",
        )

    try:
        published_storybook = storybook_service.publish_storybook(
            db=db,
            storybook_id=storybook_id,
        )

        logger.info(f"Published storybook {storybook_id}")

        return published_storybook

    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(e),
        )

# Libber-specific endpoints

@router.get("/libbers/storybooks", response_model=list[StoryBookResponse])
async def list_libber_storybooks(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
    published_only: bool = True,
):
    """
    List all storybooks available to the current Libber.
    
    Returns published storybooks from groups the Libber belongs to.
    Optionally includes unpublished storybooks if the Libber has contributed.
    
    Args:
        db: Database session
        current_user: Current authenticated Libber
        published_only: Filter to only published storybooks
        
    Returns:
        List of available storybooks
    """
    try:
        storybooks = storybook_service.get_libber_storybooks(
            db=db,
            libber_id=current_user.id,
            published_only=published_only,
        )
        
        logger.info(f"Retrieved {len(storybooks)} storybooks for libber {current_user.id}")
        
        return storybooks
        
    except Exception as e:
        logger.error(f"Error retrieving libber storybooks: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve storybooks",
        )


@router.get("/{storybook_id}/contributions/{libber_id}")
async def get_libber_contributions(
    storybook_id: UUID,
    libber_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_active_user),
):
    """
    Get a specific Libber's contributions to a storybook.
    
    Returns information about which words the Libber submitted
    and which were selected for the final story.
    
    Args:
        storybook_id: Story book ID
        libber_id: Libber user ID
        db: Database session
        current_user: Current authenticated user
        
    Returns:
        Contribution details with timestamps and selection status
        
    Raises:
        HTTPException 404: If story book not found
        HTTPException 403: If user cannot access this information
    """
    # Verify storybook exists
    storybook = storybook_service.get_storybook(db, storybook_id)
    
    if not storybook:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Story book not found",
        )
    
    # Only the Libber themselves or Uncle Mat can view contributions
    if current_user.id != libber_id and storybook.uncle_mat_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot view other users' contributions",
        )
    
    try:
        contributions = storybook_service.get_libber_contributions(
            db=db,
            storybook_id=storybook_id,
            libber_id=libber_id,
        )
        
        logger.info(f"Retrieved contributions for libber {libber_id} in storybook {storybook_id}")
        
        return {
            "storybook_id": str(storybook_id),
            "libber_id": str(libber_id),
            "contributions": contributions,
            "total_contributions": len(contributions),
            "selected_contributions": sum(1 for c in contributions if c.get("is_selected", False)),
        }
        
    except Exception as e:
        logger.error(f"Error retrieving contributions: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to retrieve contributions",
        )
