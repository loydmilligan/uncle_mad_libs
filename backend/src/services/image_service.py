"""Image generation and management service for story books."""
import logging
from typing import Optional
from uuid import UUID

from sqlalchemy.orm import Session

from ..integrations.dalle_client import DALLEClient
from ..integrations.s3_client import S3Client
from ..models import StoryBookAsset, StoryBook
from ..models.enums import AssetType

logger = logging.getLogger(__name__)


class ImageService:
    """Service for generating and managing transition images."""

    def __init__(self):
        self.dalle_client = DALLEClient()
        self.s3_client = S3Client()

    async def generate_transition_image(
        self,
        db: Session,
        storybook_id: UUID,
        position: int,
        story_context: str,
        previous_scene: Optional[str] = None,
        next_scene: Optional[str] = None,
    ) -> StoryBookAsset:
        """
        Generate a transition image for a story book.

        Args:
            db: Database session
            storybook_id: Story book ID
            position: Position in timeline
            story_context: Overall story context
            previous_scene: Previous scene description
            next_scene: Next scene description

        Returns:
            StoryBookAsset with generated image
        """
        logger.info(f"Generating transition image for storybook {storybook_id} at position {position}")

        # Generate image with DALL-E
        image_data = await self.dalle_client.generate_transition_image(
            story_context=story_context,
            previous_scene=previous_scene,
            next_scene=next_scene,
        )

        # Download image from DALL-E URL
        import httpx
        async with httpx.AsyncClient() as client:
            response = await client.get(image_data["url"])
            response.raise_for_status()
            image_bytes = response.content

        # Upload to S3
        file_path = f"storybooks/{storybook_id}/transitions/image_{position}.png"
        s3_url = await self.s3_client.upload_file(
            file_data=image_bytes,
            file_path=file_path,
            content_type="image/png",
        )

        # Create asset record
        asset = StoryBookAsset(
            storybook_id=storybook_id,
            asset_type=AssetType.IMAGE,
            asset_url=s3_url,
            position=position,
            generation_prompt=story_context,
            generation_params={
                "model": "dall-e-3",
                "size": "1024x1024",
                "quality": "standard",
                "revised_prompt": image_data.get("revised_prompt"),
            },
            metadata={
                "original_dalle_url": image_data["url"],
            },
        )

        db.add(asset)
        db.commit()
        db.refresh(asset)

        logger.info(f"Transition image created: {asset.id}")

        return asset

    async def generate_cover_image(
        self,
        db: Session,
        storybook_id: UUID,
        title: str,
        story_type: str,
        main_characters: list[str],
    ) -> StoryBookAsset:
        """Generate cover image for story book."""
        logger.info(f"Generating cover image for storybook {storybook_id}")

        # Generate with DALL-E
        image_data = await self.dalle_client.generate_cover_image(
            title=title,
            story_type=story_type,
            main_characters=main_characters,
        )

        # Download and upload to S3
        import httpx
        async with httpx.AsyncClient() as client:
            response = await client.get(image_data["url"])
            response.raise_for_status()
            image_bytes = response.content

        file_path = f"storybooks/{storybook_id}/cover.png"
        s3_url = await self.s3_client.upload_file(
            file_data=image_bytes,
            file_path=file_path,
            content_type="image/png",
        )

        # Create asset
        asset = StoryBookAsset(
            storybook_id=storybook_id,
            asset_type=AssetType.IMAGE,
            asset_url=s3_url,
            position=-1,  # Cover is position -1
            title=f"Cover: {title}",
            generation_prompt=f"Cover for {title}",
            generation_params={
                "model": "dall-e-3",
                "size": "1024x1792",
                "quality": "hd",
                "revised_prompt": image_data.get("revised_prompt"),
            },
        )

        db.add(asset)
        db.commit()
        db.refresh(asset)

        return asset
