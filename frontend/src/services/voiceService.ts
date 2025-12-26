/**
 * Voice Service
 * API service for voice transcription and audio handling
 */
import { api, apiClient } from './api';

/**
 * Transcription response from API
 */
export interface TranscriptionResponse {
  transcription: string;
  confidence: number;
  language: string;
  model: string;
}

/**
 * Voice recording options
 */
export interface VoiceRecordingOptions {
  maxDuration?: number; // in milliseconds
  mimeType?: string;
  audioBitsPerSecond?: number;
}

/**
 * Voice Service
 */
export const voiceService = {
  /**
   * Transcribe audio blob to text
   */
  transcribeAudio: async (audioBlob: Blob, language: string = 'en-US'): Promise<TranscriptionResponse> => {
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.wav');

    const response = await apiClient.post<TranscriptionResponse>('/transcribe', formData, {
      params: { language },
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });

    return response.data;
  },

  /**
   * Check if browser supports Web Audio API
   */
  isAudioSupported: (): boolean => {
    return !!(
      navigator.mediaDevices &&
      navigator.mediaDevices.getUserMedia &&
      window.MediaRecorder
    );
  },

  /**
   * Request microphone permission
   */
  requestMicrophonePermission: async (): Promise<MediaStream> => {
    if (!voiceService.isAudioSupported()) {
      throw new Error('Audio recording is not supported in this browser');
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      return stream;
    } catch (error) {
      if (error instanceof Error) {
        if (error.name === 'NotAllowedError') {
          throw new Error('Microphone permission denied. Please allow microphone access.');
        } else if (error.name === 'NotFoundError') {
          throw new Error('No microphone found. Please connect a microphone.');
        } else {
          throw new Error(`Failed to access microphone: ${error.message}`);
        }
      }
      throw error;
    }
  },

  /**
   * Create audio recorder from stream
   */
  createRecorder: (
    stream: MediaStream,
    options: VoiceRecordingOptions = {}
  ): MediaRecorder => {
    const defaultOptions = {
      mimeType: 'audio/webm',
      audioBitsPerSecond: 128000,
    };

    // Find supported MIME type
    let mimeType = options.mimeType || defaultOptions.mimeType;
    if (!MediaRecorder.isTypeSupported(mimeType)) {
      // Fallback options
      const fallbackTypes = ['audio/webm', 'audio/ogg', 'audio/mp4', 'audio/wav'];
      const supportedType = fallbackTypes.find((type) => MediaRecorder.isTypeSupported(type));
      if (supportedType) {
        mimeType = supportedType;
      } else {
        // Let browser choose default
        mimeType = '';
      }
    }

    const recorder = new MediaRecorder(stream, {
      mimeType: mimeType || undefined,
      audioBitsPerSecond: options.audioBitsPerSecond || defaultOptions.audioBitsPerSecond,
    });

    return recorder;
  },

  /**
   * Convert audio blob to WAV format (if needed for API compatibility)
   */
  convertToWav: async (audioBlob: Blob): Promise<Blob> => {
    // For now, return as-is. In production, you might want to convert to WAV
    // using a library like lamejs or audiocontext
    return audioBlob;
  },

  /**
   * Get audio duration from blob
   */
  getAudioDuration: async (audioBlob: Blob): Promise<number> => {
    return new Promise((resolve, reject) => {
      const audio = new Audio();
      audio.preload = 'metadata';

      audio.onloadedmetadata = () => {
        URL.revokeObjectURL(audio.src);
        resolve(audio.duration);
      };

      audio.onerror = () => {
        URL.revokeObjectURL(audio.src);
        reject(new Error('Failed to load audio metadata'));
      };

      audio.src = URL.createObjectURL(audioBlob);
    });
  },

  /**
   * Check if audio blob is valid and has content
   */
  isValidAudio: async (audioBlob: Blob): Promise<boolean> => {
    if (!audioBlob || audioBlob.size === 0) {
      return false;
    }

    try {
      const duration = await voiceService.getAudioDuration(audioBlob);
      return duration > 0;
    } catch {
      return false;
    }
  },

  /**
   * Stop all audio streams
   */
  stopStream: (stream: MediaStream): void => {
    stream.getTracks().forEach((track) => track.stop());
  },
};

export default voiceService;
