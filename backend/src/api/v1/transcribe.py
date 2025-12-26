"""Voice transcription endpoints."""
from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from pydantic import BaseModel

from ...middleware.auth import get_current_active_user
from ...models.user import User
from ...integrations.deepgram_client import DeepgramClient

router = APIRouter(tags=["transcription"])


class TranscriptionResponse(BaseModel):
    """Response schema for transcription."""

    transcription: str
    confidence: float
    language: str
    model: str


@router.post("/transcribe", response_model=TranscriptionResponse)
async def transcribe_audio(
    audio: UploadFile = File(...),
    language: str = "en-US",
    current_user: User = Depends(get_current_active_user),
    deepgram_client: DeepgramClient = Depends(lambda: DeepgramClient()),
):
    """Transcribe audio file to text using Deepgram STT.

    This endpoint is used for general voice-to-text transcription,
    such as testing voice input or transcribing audio before submission.

    Args:
        audio: Audio file upload (WAV, MP3, OGG, etc.)
        language: Language code (default: en-US)
        current_user: Current authenticated user
        deepgram_client: Deepgram STT client

    Returns:
        Transcription result with confidence score

    Raises:
        HTTPException: If transcription fails
    """
    # Read audio data
    try:
        audio_data = await audio.read()
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Failed to read audio file: {str(e)}",
        )

    # Transcribe audio
    try:
        model = DeepgramClient.get_recommended_model()
        transcription, confidence = await deepgram_client.transcribe_audio(
            audio_data=audio_data,
            language=language,
            model=model,
        )

        if not transcription:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No speech detected in audio",
            )

        return TranscriptionResponse(
            transcription=transcription,
            confidence=confidence,
            language=language,
            model=model,
        )

    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Transcription failed: {str(e)}",
        )
