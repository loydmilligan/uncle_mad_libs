"""LLM client for AI story generation using OpenRouter."""
import logging
from typing import Any, Dict, Optional
import httpx

from ..config import settings

logger = logging.getLogger(__name__)

MessageParam = Dict[str, Any]


class ClaudeClient:
    """Client for interacting with LLMs via OpenRouter."""

    def __init__(self, model: Optional[str] = None):
        """Initialize OpenRouter client with API key.

        Args:
            model: Model to use (defaults to OPENROUTER_STORY_MODEL)
        """
        self.api_key = settings.OPENROUTER_API_KEY
        self.base_url = "https://openrouter.ai/api/v1"
        self.model = model or settings.OPENROUTER_STORY_MODEL
        self.max_tokens = 4096

        if not self.api_key:
            logger.warning("OpenRouter API key not configured")

    def _get_headers(self) -> dict:
        """Get headers for OpenRouter API requests."""
        return {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
            "HTTP-Referer": "http://localhost:3000",
            "X-Title": "Uncle Mad Libs",
        }

    def create_message(
        self,
        messages: list[MessageParam],
        system: Optional[str] = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
    ) -> Any:
        """
        Create a message using OpenRouter (synchronous).

        Args:
            messages: List of message dictionaries with 'role' and 'content'
            system: System prompt to set context
            temperature: Sampling temperature (0-1)
            max_tokens: Maximum tokens in response

        Returns:
            OpenAI-compatible response

        Raises:
            Exception: If API call fails
        """
        if not self.api_key:
            raise Exception("OpenRouter API key not configured")

        try:
            # Add system message at the beginning if provided
            api_messages = []
            if system:
                api_messages.append({"role": "system", "content": system})
            api_messages.extend(messages)

            # Make direct HTTP request to OpenRouter
            with httpx.Client() as client:
                response = client.post(
                    f"{self.base_url}/chat/completions",
                    headers=self._get_headers(),
                    json={
                        "model": self.model,
                        "messages": api_messages,
                        "temperature": temperature,
                        "max_tokens": max_tokens or self.max_tokens,
                    },
                    timeout=60.0,
                )
                response.raise_for_status()
                return response.json()
        except Exception as e:
            logger.error(f"Error calling OpenRouter API: {e}", exc_info=True)
            raise

    async def create_message_async(
        self,
        messages: list[MessageParam],
        system: Optional[str] = None,
        temperature: float = 1.0,
        max_tokens: Optional[int] = None,
    ) -> Any:
        """
        Create a message using OpenRouter (asynchronous).

        Args:
            messages: List of message dictionaries
            system: System prompt
            temperature: Sampling temperature (0-1)
            max_tokens: Maximum tokens in response

        Returns:
            OpenAI-compatible response
        """
        if not self.api_key:
            raise Exception("OpenRouter API key not configured")

        try:
            # Add system message at the beginning if provided
            api_messages = []
            if system:
                api_messages.append({"role": "system", "content": system})
            api_messages.extend(messages)

            # Make direct async HTTP request to OpenRouter
            async with httpx.AsyncClient() as client:
                payload = {
                    "model": self.model,
                    "messages": api_messages,
                    "temperature": temperature,
                    "max_tokens": max_tokens or self.max_tokens,
                }
                headers = self._get_headers()

                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json=payload,
                    timeout=60.0,
                )

                response.raise_for_status()
                return response.json()
        except Exception as e:
            logger.error(f"Error calling OpenRouter API: {e}", exc_info=True)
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

        # Extract text from OpenAI-compatible JSON response
        story_text = response["choices"][0]["message"]["content"] or ""
        return story_text.strip()

    async def generate_story_async(
        self,
        story_type: str,
        requirements: dict,
        conversation_history: Optional[list[MessageParam]] = None,
    ) -> str:
        """Async version of generate_story."""
        system_prompt = f"""You are a helpful story creation assistant helping Uncle Mats create {story_type.replace('_', ' ')}s for children aged 5-10.

WORKFLOW GUIDANCE:
You are helping the user through a multi-step story creation process:
1. CHAT PHASE: Discuss and refine story ideas with the user
2. REVIEW PHASE: User reviews and edits the story elements
3. FINALIZE PHASE: Story is prepared for the children

YOUR ROLE IN EACH PHASE:

CHAT PHASE (Current):
- Collaborate with the user to develop story ideas
- Ask clarifying questions about characters, setting, plot, and moral
- When the user seems satisfied with a story concept, generate a COMPLETE story
- After generating a complete story, ALWAYS guide the user to next steps by saying:

  "I've created a complete story for you! Here are your options:

  ✓ Type 'review' to see the story elements (characters, setting, plot, moral) and make any edits
  ✓ Tell me what you'd like to change (e.g., 'make the character older' or 'change the setting')
  ✓ Ask me to generate a completely different story

  What would you like to do?"

STORY REQUIREMENTS:
- Age-appropriate and educational
- Engaging with clear characters and plot
- Include a moral or lesson
- 200-500 words in length
- Written in a warm, encouraging tone
- Must have: title, characters, setting, plot (beginning/middle/end), and moral

MAD LIBS PLANNING (CRITICAL):
These stories will be turned into Mad Libs activities for children. As you write, strategically plan for educational word replacements:

1. SYNONYMS: Include pairs of words that can teach synonyms
   - Example: "happy/joyful", "big/enormous", "walked/strolled"
   - Place these where children can learn word variety

2. RHYMING WORDS: Include words that create rhyming opportunities
   - Example: "cat/hat", "play/day", "moon/soon"
   - Especially useful in verses or repeated phrases

3. PARTS OF SPEECH VARIETY: Ensure you include:
   - Interesting adjectives (not just "good/bad")
   - Vivid verbs (not just "went/said")
   - Specific nouns (animals, objects, places)
   - Adverbs that show manner (quickly, quietly, bravely)

4. EDUCATIONAL CONCEPTS: Plan replaceable words that teach:
   - Emotions (excited, nervous, proud, confused)
   - Size comparisons (tiny, huge, medium, gigantic)
   - Time concepts (morning, evening, suddenly, later)
   - Numbers and counting opportunities

5. CONTEXT CLUES: Make sure surrounding sentences provide context so children can guess appropriate replacements

IMPORTANT REMINDERS:
- ALWAYS start stories with a clear, engaging title on its own line (e.g., "The Brave Little Mouse" or "Luna's Adventure")
- Keep conversation context - remember the current story you're working on
- Don't generate a new story unless explicitly asked
- Guide the user through the workflow
- Be conversational and helpful"""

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

        # Extract text from OpenAI-compatible JSON response
        story_text = response["choices"][0]["message"]["content"] or ""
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
- title: String (the story title - extract from the first line or infer a good title)
- characters: Array of {name, role (main/antagonist/supporting), description}
- setting: {time, place, atmosphere}
- plot: {beginning, middle, end}
- moral: String (the lesson/moral)
- style: String (narrative style)
- themes: Array of theme strings

Be thorough and specific. If the story starts with a title on its own line, use that. Otherwise, create an engaging, appropriate title."""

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

        # Extract text from OpenAI-compatible JSON response
        elements_text = response["choices"][0]["message"]["content"] or ""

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
                "title": "Untitled Story",
                "characters": [],
                "setting": {"time": "", "place": "", "atmosphere": ""},
                "plot": {"beginning": "", "middle": "", "end": ""},
                "moral": "",
                "style": "",
                "themes": []
            }


# Global Claude client instance
claude_client = ClaudeClient()
