"""DALL-E 3 image generation client for transition images."""
import logging
from typing import Optional
import httpx
from openai import AsyncOpenAI

from ..config import settings

logger = logging.getLogger(__name__)


class DALLEClient:
    """
    Client for generating images using OpenAI's DALL-E 3.

    Used for creating transition images between story book segments.
    """

    def __init__(self):
        """Initialize DALL-E client."""
        self.client = AsyncOpenAI(api_key=settings.OPENAI_API_KEY)
        self.model = "dall-e-3"
        self.default_size = "1024x1024"  # Square format for story books
        self.default_quality = "standard"  # or "hd" for higher quality

    async def generate_image(
        self,
        prompt: str,
        size: str = "1024x1024",
        quality: str = "standard",
        style: str = "vivid",
    ) -> dict:
        """
        Generate an image using DALL-E 3.

        Args:
            prompt: Text description of the image to generate
            size: Image size (1024x1024, 1024x1792, or 1792x1024)
            quality: Image quality ("standard" or "hd")
            style: Image style ("vivid" or "natural")

        Returns:
            dict with keys:
                - url: URL of the generated image
                - revised_prompt: The actual prompt used by DALL-E
                - b64_json: Base64 encoded image data (if requested)

        Raises:
            Exception: If generation fails
        """
        try:
            logger.info(f"Generating DALL-E image with prompt: {prompt[:100]}...")

            response = await self.client.images.generate(
                model=self.model,
                prompt=prompt,
                size=size,
                quality=quality,
                style=style,
                n=1,  # Generate 1 image
            )

            image_data = response.data[0]

            result = {
                "url": image_data.url,
                "revised_prompt": image_data.revised_prompt,
            }

            logger.info(f"DALL-E image generated successfully: {result['url']}")

            return result

        except Exception as e:
            logger.error(f"DALL-E generation failed: {e}", exc_info=True)
            raise

    async def generate_transition_image(
        self,
        story_context: str,
        previous_scene: Optional[str] = None,
        next_scene: Optional[str] = None,
    ) -> dict:
        """
        Generate a transition image for a story book.

        Args:
            story_context: Overall story context
            previous_scene: Description of the previous scene
            next_scene: Description of the next scene

        Returns:
            dict with image URL and metadata
        """
        # Build prompt for transition image
        prompt_parts = [
            "Create a colorful, child-friendly cartoon illustration for a children's story book.",
            f"Story context: {story_context}",
        ]

        if previous_scene:
            prompt_parts.append(f"This transitions from: {previous_scene}")

        if next_scene:
            prompt_parts.append(f"This transitions to: {next_scene}")

        prompt_parts.extend([
            "Style: Simple, clean animation style suitable for ages 5-10.",
            "Mood: Cheerful, engaging, age-appropriate.",
            "No text or words in the image.",
        ])

        prompt = " ".join(prompt_parts)

        # Limit prompt length (DALL-E has a 4000 character limit)
        if len(prompt) > 3500:
            prompt = prompt[:3500] + "..."

        return await self.generate_image(
            prompt=prompt,
            size="1024x1024",
            quality="standard",
            style="vivid",
        )

    async def generate_cover_image(
        self,
        title: str,
        story_type: str,
        main_characters: list[str],
    ) -> dict:
        """
        Generate a cover image for a story book.

        Args:
            title: Story title
            story_type: Type of story (fairy tale, adventure, etc.)
            main_characters: List of main character descriptions

        Returns:
            dict with image URL and metadata
        """
        characters_desc = ", ".join(main_characters[:3])  # Limit to 3 characters

        prompt = f"""Create a vibrant, eye-catching cover illustration for a children's {story_type} titled "{title}".

Main characters: {characters_desc}

Style: Colorful, engaging cartoon art suitable for children ages 5-10.
Composition: Characters in the foreground with a scenic background that hints at the story's setting.
Mood: Exciting, inviting, friendly.
Quality: Professional children's book illustration style.
No text or title in the image - just the illustration."""

        return await self.generate_image(
            prompt=prompt,
            size="1024x1792",  # Portrait orientation for cover
            quality="hd",  # Higher quality for cover
            style="vivid",
        )

    def validate_prompt(self, prompt: str) -> bool:
        """
        Validate prompt for DALL-E safety and content policy.

        Args:
            prompt: The prompt to validate

        Returns:
            True if valid, False otherwise
        """
        if not prompt or len(prompt) < 10:
            logger.warning("Prompt too short")
            return False

        if len(prompt) > 4000:
            logger.warning("Prompt too long")
            return False

        # Check for prohibited content keywords
        # This is a basic check - OpenAI's API will do full moderation
        prohibited_keywords = ["violent", "gore", "inappropriate", "adult"]
        prompt_lower = prompt.lower()

        if any(keyword in prompt_lower for keyword in prohibited_keywords):
            logger.warning(f"Prompt contains prohibited keywords")
            return False

        return True
