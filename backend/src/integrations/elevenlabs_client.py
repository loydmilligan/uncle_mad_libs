"""ElevenLabs text-to-speech client for audio narration."""
import logging
from typing import Optional
import httpx

from ..config import settings

logger = logging.getLogger(__name__)


class ElevenLabsClient:
    """
    Client for generating speech using ElevenLabs API.

    Used for creating AI narration for story books when Uncle Mat
    doesn't record their own voice.
    """

    def __init__(self):
        """Initialize ElevenLabs client."""
        self.api_key = settings.ELEVENLABS_API_KEY
        self.base_url = "https://api.elevenlabs.io/v1"
        self.default_voice_id = "21m00Tcm4TlvDq8ikWAM"  # Rachel voice (friendly, clear)
        self.default_model = "eleven_multilingual_v2"

    async def text_to_speech(
        self,
        text: str,
        voice_id: Optional[str] = None,
        model_id: Optional[str] = None,
        voice_settings: Optional[dict] = None,
    ) -> bytes:
        """
        Convert text to speech audio.

        Args:
            text: Text to convert to speech
            voice_id: ElevenLabs voice ID (default: Rachel)
            model_id: Model to use (default: eleven_multilingual_v2)
            voice_settings: Voice customization settings

        Returns:
            Audio data as bytes (MP3 format)

        Raises:
            Exception: If TTS generation fails
        """
        try:
            voice_id = voice_id or self.default_voice_id
            model_id = model_id or self.default_model

            # Default voice settings optimized for children's stories
            if voice_settings is None:
                voice_settings = {
                    "stability": 0.5,  # Balanced stability
                    "similarity_boost": 0.75,  # Good clarity
                    "style": 0.3,  # Slight expressiveness
                    "use_speaker_boost": True,  # Better quality
                }

            url = f"{self.base_url}/text-to-speech/{voice_id}"

            headers = {
                "xi-api-key": self.api_key,
                "Content-Type": "application/json",
            }

            payload = {
                "text": text,
                "model_id": model_id,
                "voice_settings": voice_settings,
            }

            logger.info(f"Generating TTS for text: {text[:100]}...")

            async with httpx.AsyncClient(timeout=60.0) as client:
                response = await client.post(url, headers=headers, json=payload)
                response.raise_for_status()

                audio_data = response.content

            logger.info(f"TTS generated successfully: {len(audio_data)} bytes")

            return audio_data

        except Exception as e:
            logger.error(f"ElevenLabs TTS failed: {e}", exc_info=True)
            raise

    async def get_available_voices(self) -> list[dict]:
        """
        Get list of available voices.

        Returns:
            List of voice dictionaries with id, name, and metadata
        """
        try:
            url = f"{self.base_url}/voices"

            headers = {
                "xi-api-key": self.api_key,
            }

            async with httpx.AsyncClient() as client:
                response = await client.get(url, headers=headers)
                response.raise_for_status()

                data = response.json()
                voices = data.get("voices", [])

            return voices

        except Exception as e:
            logger.error(f"Failed to get voices: {e}", exc_info=True)
            raise

    async def generate_narration(
        self,
        story_text: str,
        narration_style: str = "storyteller",
    ) -> bytes:
        """
        Generate narration for a story book.

        Args:
            story_text: Full story text to narrate
            narration_style: Style of narration (storyteller, dramatic, calm)

        Returns:
            Audio data as bytes
        """
        # Choose voice based on style
        voice_map = {
            "storyteller": "21m00Tcm4TlvDq8ikWAM",  # Rachel - warm, friendly
            "dramatic": "EXAVITQu4vr4xnSDxMaL",  # Bella - expressive
            "calm": "pNInz6obpgDQGcFmaJgB",  # Adam - calm, soothing
        }

        voice_id = voice_map.get(narration_style, self.default_voice_id)

        # Adjust voice settings based on style
        settings_map = {
            "storyteller": {
                "stability": 0.4,
                "similarity_boost": 0.75,
                "style": 0.5,  # More expressive
                "use_speaker_boost": True,
            },
            "dramatic": {
                "stability": 0.3,
                "similarity_boost": 0.8,
                "style": 0.7,  # Very expressive
                "use_speaker_boost": True,
            },
            "calm": {
                "stability": 0.7,  # More stable
                "similarity_boost": 0.7,
                "style": 0.2,  # Less dramatic
                "use_speaker_boost": True,
            },
        }

        voice_settings = settings_map.get(narration_style, None)

        return await self.text_to_speech(
            text=story_text,
            voice_id=voice_id,
            voice_settings=voice_settings,
        )

    async def generate_narration_segments(
        self,
        text_segments: list[str],
        narration_style: str = "storyteller",
    ) -> list[bytes]:
        """
        Generate narration for multiple text segments.

        Args:
            text_segments: List of text segments to narrate
            narration_style: Style of narration

        Returns:
            List of audio data bytes for each segment
        """
        audio_segments = []

        for i, text in enumerate(text_segments):
            logger.info(f"Generating segment {i+1}/{len(text_segments)}")
            audio_data = await self.generate_narration(
                story_text=text,
                narration_style=narration_style,
            )
            audio_segments.append(audio_data)

        return audio_segments

    def validate_text(self, text: str) -> bool:
        """
        Validate text for TTS generation.

        Args:
            text: Text to validate

        Returns:
            True if valid, False otherwise
        """
        if not text or len(text) < 1:
            logger.warning("Text too short")
            return False

        # ElevenLabs has a limit of 5000 characters per request for standard plan
        if len(text) > 5000:
            logger.warning("Text too long (max 5000 chars)")
            return False

        return True
