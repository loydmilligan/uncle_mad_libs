"""Anthropic Claude client for AI story generation."""
import logging
from typing import Optional

from anthropic import Anthropic, AsyncAnthropic
from anthropic.types import Message, MessageParam

from ..config import settings

logger = logging.getLogger(__name__)


class ClaudeClient:
    """Client for interacting with Anthropic's Claude API."""

    def __init__(self):
        """Initialize Claude client with API key."""
        if not settings.ANTHROPIC_API_KEY:
            logger.warning("Anthropic API key not configured")
            self.client = None
            self.async_client = None
        else:
            self.client = Anthropic(api_key=settings.ANTHROPIC_API_KEY)
            self.async_client = AsyncAnthropic(api_key=settings.ANTHROPIC_API_KEY)

        self.model = "claude-3-5-sonnet-20241022"  # Latest Claude model
        self.max_tokens = 4096

    def create_message(
        self,
        messages: list[MessageParam],
        system: Optional[str] = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
    ) -> Message:
        """
        Create a message using Claude (synchronous).

        Args:
            messages: List of message dictionaries with 'role' and 'content'
            system: System prompt to set context
            temperature: Sampling temperature (0-1)
            max_tokens: Maximum tokens in response

        Returns:
            Claude Message response

        Raises:
            Exception: If API call fails
        """
        if not self.client:
            raise Exception("Anthropic API key not configured")

        try:
            response = self.client.messages.create(
                model=self.model,
                max_tokens=max_tokens or self.max_tokens,
                temperature=temperature,
                system=system,
                messages=messages,
            )
            return response
        except Exception as e:
            logger.error(f"Error calling Claude API: {e}", exc_info=True)
            raise

    async def create_message_async(
        self,
        messages: list[MessageParam],
        system: Optional[str] = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
    ) -> Message:
        """
        Create a message using Claude (asynchronous).

        Args:
            messages: List of message dictionaries
            system: System prompt
            temperature: Sampling temperature (0-1)
            max_tokens: Maximum tokens in response

        Returns:
            Claude Message response
        """
        if not self.async_client:
            raise Exception("Anthropic API key not configured")

        try:
            response = await self.async_client.messages.create(
                model=self.model,
                max_tokens=max_tokens or self.max_tokens,
                temperature=temperature,
                system=system,
                messages=messages,
            )
            return response
        except Exception as e:
            logger.error(f"Error calling Claude API: {e}", exc_info=True)
            raise

    def generate_story(
        self,
        story_type: str,
        requirements: dict,
        conversation_history: Optional[list[MessageParam]] = None,
    ) -> str:
        """
        Generate a story using Claude based on requirements.

        Args:
            story_type: Type of story (fairy_tale, moral_story, short_story)
            requirements: Story requirements (themes, characters, setting, etc.)
            conversation_history: Previous chat messages for context

        Returns:
            Generated story text
        """
        system_prompt = f"""You are a creative storyteller helping create {story_type.replace('_', ' ')}s for children aged 5-10.

Your stories should be:
- Age-appropriate and educational
- Engaging with clear characters and plot
- Include a moral or lesson
- 200-500 words in length
- Written in a warm, encouraging tone

Generate a complete story based on the user's requirements."""

        messages = conversation_history or []

        # Add requirements as user message if not in conversation history
        if not conversation_history:
            requirements_text = "\n".join([
                f"- {key}: {value}" for key, value in requirements.items()
            ])
            messages.append({
                "role": "user",
                "content": f"Please create a {story_type.replace('_', ' ')} with these requirements:\n{requirements_text}"
            })

        response = self.create_message(
            messages=messages,
            system=system_prompt,
            temperature=0.9,  # Higher creativity
        )

        # Extract text from response
        story_text = ""
        for block in response.content:
            if block.type == "text":
                story_text += block.text

        return story_text.strip()

    async def generate_story_async(
        self,
        story_type: str,
        requirements: dict,
        conversation_history: Optional[list[MessageParam]] = None,
    ) -> str:
        """Async version of generate_story."""
        system_prompt = f"""You are a creative storyteller helping create {story_type.replace('_', ' ')}s for children aged 5-10.

Your stories should be:
- Age-appropriate and educational
- Engaging with clear characters and plot
- Include a moral or lesson
- 200-500 words in length
- Written in a warm, encouraging tone

Generate a complete story based on the user's requirements."""

        messages = conversation_history or []

        if not conversation_history:
            requirements_text = "\n".join([
                f"- {key}: {value}" for key, value in requirements.items()
            ])
            messages.append({
                "role": "user",
                "content": f"Please create a {story_type.replace('_', ' ')} with these requirements:\n{requirements_text}"
            })

        response = await self.create_message_async(
            messages=messages,
            system=system_prompt,
            temperature=0.9,
        )

        story_text = ""
        for block in response.content:
            if block.type == "text":
                story_text += block.text

        return story_text.strip()

    def extract_story_elements(self, story_text: str) -> dict:
        """
        Extract structured elements from a story using Claude.

        Args:
            story_text: The complete story text

        Returns:
            Dictionary with characters, setting, plot, moral, style, themes
        """
        system_prompt = """You are a story analyzer. Extract structured elements from stories.

Return a JSON object with:
- characters: Array of {name, role (main/antagonist/supporting), description}
- setting: {time, place, atmosphere}
- plot: {beginning, middle, end}
- moral: String (the lesson/moral)
- style: String (narrative style)
- themes: Array of theme strings

Be thorough and specific."""

        messages = [{
            "role": "user",
            "content": f"Extract the story elements from this story:\n\n{story_text}"
        }]

        response = self.create_message(
            messages=messages,
            system=system_prompt,
            temperature=0.3,  # Lower temperature for structured extraction
        )

        import json

        elements_text = ""
        for block in response.content:
            if block.type == "text":
                elements_text += block.text

        try:
            # Try to parse JSON from response
            # Claude might wrap it in markdown code blocks
            if "```json" in elements_text:
                elements_text = elements_text.split("```json")[1].split("```")[0].strip()
            elif "```" in elements_text:
                elements_text = elements_text.split("```")[1].split("```")[0].strip()

            return json.loads(elements_text)
        except json.JSONDecodeError:
            logger.error(f"Failed to parse story elements JSON: {elements_text}")
            # Return a basic structure if parsing fails
            return {
                "characters": [],
                "setting": {"time": "", "place": "", "atmosphere": ""},
                "plot": {"beginning": "", "middle": "", "end": ""},
                "moral": "",
                "style": "",
                "themes": []
            }


# Global Claude client instance
claude_client = ClaudeClient()
