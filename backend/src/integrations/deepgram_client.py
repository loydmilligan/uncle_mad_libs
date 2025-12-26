"""
Deepgram Speech-to-Text Client
Handles voice transcription for Libber word submissions.
"""
import logging
import os
from typing import Optional, Tuple
import httpx

logger = logging.getLogger(__name__)


class DeepgramClient:
    """
    Client for Deepgram Speech-to-Text API.

    Provides transcription services for Libber voice input with confidence scoring.
    """

    def __init__(self, api_key: Optional[str] = None):
        """
        Initialize Deepgram client.

        Args:
            api_key: Deepgram API key (reads from env if not provided)

        Raises:
            ValueError: If API key not provided or found in environment
        """
        self.api_key = api_key or os.getenv("DEEPGRAM_API_KEY")
        if not self.api_key:
            raise ValueError(
                "Deepgram API key not found. Set DEEPGRAM_API_KEY environment variable."
            )

        self.base_url = "https://api.deepgram.com/v1"
        self.headers = {
            "Authorization": f"Token {self.api_key}",
            "Content-Type": "audio/*",
        }

    async def transcribe_audio(
        self,
        audio_data: bytes,
        language: str = "en-US",
        model: str = "nova-2",
    ) -> Tuple[str, float]:
        """
        Transcribe audio to text using Deepgram API.

        Args:
            audio_data: Audio file data as bytes
            language: Language code (default: en-US)
            model: Deepgram model to use (nova-2 recommended for children's voices)

        Returns:
            Tuple of (transcription, confidence_score)
            - transcription: The transcribed text
            - confidence_score: Confidence score 0.0-1.0

        Raises:
            Exception: If transcription fails
        """
        url = f"{self.base_url}/listen"
        params = {
            "model": model,
            "language": language,
            "punctuate": False,  # Don't add punctuation for single words
            "smart_format": False,  # Don't format numbers/dates for single words
            "utterances": False,  # Don't split into utterances
        }

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    url,
                    headers=self.headers,
                    params=params,
                    content=audio_data,
                )
                response.raise_for_status()

            result = response.json()

            # Extract transcription and confidence from response
            if (
                result
                and "results" in result
                and "channels" in result["results"]
                and len(result["results"]["channels"]) > 0
            ):
                channel = result["results"]["channels"][0]

                if (
                    "alternatives" in channel
                    and len(channel["alternatives"]) > 0
                ):
                    alternative = channel["alternatives"][0]
                    transcript = alternative.get("transcript", "").strip()
                    confidence = alternative.get("confidence", 0.0)

                    logger.info(
                        f"Transcribed audio: '{transcript}' (confidence: {confidence:.2f})"
                    )

                    return (transcript, confidence)

            # If we get here, response format was unexpected
            logger.warning(f"Unexpected Deepgram response format: {result}")
            return ("", 0.0)

        except httpx.HTTPError as e:
            logger.error(f"Deepgram API request failed: {e}")
            raise Exception(f"Speech-to-text transcription failed: {e}")
        except Exception as e:
            logger.error(f"Unexpected error during transcription: {e}")
            raise

    async def transcribe_file(
        self,
        file_path: str,
        language: str = "en-US",
        model: str = "nova-2",
    ) -> Tuple[str, float]:
        """
        Transcribe an audio file.

        Args:
            file_path: Path to audio file
            language: Language code (default: en-US)
            model: Deepgram model to use

        Returns:
            Tuple of (transcription, confidence_score)

        Raises:
            FileNotFoundError: If audio file not found
            Exception: If transcription fails
        """
        try:
            with open(file_path, "rb") as audio_file:
                audio_data = audio_file.read()

            return await self.transcribe_audio(audio_data, language, model)

        except FileNotFoundError:
            logger.error(f"Audio file not found: {file_path}")
            raise
        except Exception as e:
            logger.error(f"Failed to transcribe file {file_path}: {e}")
            raise

    async def transcribe_url(
        self,
        audio_url: str,
        language: str = "en-US",
        model: str = "nova-2",
    ) -> Tuple[str, float]:
        """
        Transcribe audio from a URL.

        Args:
            audio_url: URL to audio file
            language: Language code (default: en-US)
            model: Deepgram model to use

        Returns:
            Tuple of (transcription, confidence_score)

        Raises:
            Exception: If transcription fails
        """
        url = f"{self.base_url}/listen"
        params = {
            "model": model,
            "language": language,
            "punctuate": False,
            "smart_format": False,
            "utterances": False,
        }

        payload = {"url": audio_url}

        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    url,
                    headers={
                        "Authorization": f"Token {self.api_key}",
                        "Content-Type": "application/json",
                    },
                    params=params,
                    json=payload,
                )
                response.raise_for_status()

            result = response.json()

            # Extract transcription and confidence
            if (
                result
                and "results" in result
                and "channels" in result["results"]
                and len(result["results"]["channels"]) > 0
            ):
                channel = result["results"]["channels"][0]

                if (
                    "alternatives" in channel
                    and len(channel["alternatives"]) > 0
                ):
                    alternative = channel["alternatives"][0]
                    transcript = alternative.get("transcript", "").strip()
                    confidence = alternative.get("confidence", 0.0)

                    logger.info(
                        f"Transcribed audio from URL: '{transcript}' "
                        f"(confidence: {confidence:.2f})"
                    )

                    return (transcript, confidence)

            logger.warning(f"Unexpected Deepgram response format: {result}")
            return ("", 0.0)

        except httpx.HTTPError as e:
            logger.error(f"Deepgram API request failed: {e}")
            raise Exception(f"Speech-to-text transcription failed: {e}")
        except Exception as e:
            logger.error(f"Unexpected error during URL transcription: {e}")
            raise

    def is_confidence_acceptable(
        self,
        confidence: float,
        threshold: float = 0.7,
    ) -> bool:
        """
        Check if transcription confidence meets threshold.

        Args:
            confidence: Confidence score 0.0-1.0
            threshold: Minimum acceptable confidence (default: 0.7)

        Returns:
            True if confidence is acceptable
        """
        return confidence >= threshold

    @staticmethod
    def get_recommended_model() -> str:
        """
        Get recommended Deepgram model for children's voices.

        Returns:
            Model name string
        """
        # Nova-2 is recommended for general use including children
        # Could be upgraded to Nova-3 when available
        return "nova-2"
