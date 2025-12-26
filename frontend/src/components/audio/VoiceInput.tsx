/**
 * VoiceInput Component
 * Voice recording component using Web Speech API and MediaRecorder
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  Button,
  IconButton,
  VStack,
  HStack,
  Text,
  Progress,
  useToast,
  Tooltip,
} from '@chakra-ui/react';
import { FaMicrophone, FaStop, FaPlay, FaPause } from 'react-icons/fa';
import { voiceService } from '../../services/voiceService';

export interface VoiceInputProps {
  /** Callback when recording is complete */
  onRecordingComplete?: (audioBlob: Blob) => void;
  /** Callback when transcription is complete */
  onTranscriptionComplete?: (transcription: string, confidence: number) => void;
  /** Maximum recording duration in seconds */
  maxDuration?: number;
  /** Auto-transcribe after recording */
  autoTranscribe?: boolean;
  /** Language for transcription */
  language?: string;
  /** Disabled state */
  disabled?: boolean;
}

type RecordingState = 'idle' | 'recording' | 'paused' | 'completed';

/**
 * Voice input component with recording, playback, and transcription
 */
export const VoiceInput: React.FC<VoiceInputProps> = ({
  onRecordingComplete,
  onTranscriptionComplete,
  maxDuration = 30, // 30 seconds default
  autoTranscribe = false,
  language = 'en-US',
  disabled = false,
}) => {
  const toast = useToast();

  // State
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  // Refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  // Check audio support on mount
  useEffect(() => {
    if (!voiceService.isAudioSupported()) {
      toast({
        title: 'Audio Not Supported',
        description: 'Your browser does not support audio recording',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  }, [toast]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      if (mediaStreamRef.current) {
        voiceService.stopStream(mediaStreamRef.current);
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  /**
   * Request microphone permission and start recording
   */
  const startRecording = async () => {
    try {
      // Request permission and get stream
      const stream = await voiceService.requestMicrophonePermission();
      mediaStreamRef.current = stream;
      setPermissionGranted(true);

      // Create recorder
      const recorder = voiceService.createRecorder(stream, {
        maxDuration: maxDuration * 1000,
      });
      mediaRecorderRef.current = recorder;

      // Reset chunks
      audioChunksRef.current = [];

      // Handle data available
      recorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      // Handle recording stop
      recorder.onstop = async () => {
        const blob = new Blob(audioChunksRef.current, {
          type: recorder.mimeType || 'audio/webm',
        });

        // Validate audio
        const isValid = await voiceService.isValidAudio(blob);
        if (!isValid) {
          toast({
            title: 'Invalid Recording',
            description: 'No audio detected. Please try again.',
            status: 'warning',
            duration: 3000,
            isClosable: true,
          });
          setRecordingState('idle');
          return;
        }

        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setRecordingState('completed');

        // Callback
        if (onRecordingComplete) {
          onRecordingComplete(blob);
        }

        // Auto-transcribe if enabled
        if (autoTranscribe) {
          await transcribeAudio(blob);
        }
      };

      // Start recording
      recorder.start();
      setRecordingState('recording');
      setRecordingDuration(0);

      // Start timer
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => {
          const newDuration = prev + 1;
          // Auto-stop at max duration
          if (newDuration >= maxDuration) {
            stopRecording();
          }
          return newDuration;
        });
      }, 1000);

      toast({
        title: 'Recording Started',
        description: `Max duration: ${maxDuration} seconds`,
        status: 'info',
        duration: 2000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Recording Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  /**
   * Stop recording
   */
  const stopRecording = () => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }

    if (timerIntervalRef.current) {
      clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }

    if (mediaStreamRef.current) {
      voiceService.stopStream(mediaStreamRef.current);
      mediaStreamRef.current = null;
    }
  };

  /**
   * Play recorded audio
   */
  const playAudio = () => {
    if (!audioUrl) return;

    if (audioElementRef.current) {
      audioElementRef.current.play();
      setIsPlaying(true);
    } else {
      const audio = new Audio(audioUrl);
      audioElementRef.current = audio;

      audio.onended = () => {
        setIsPlaying(false);
      };

      audio.play();
      setIsPlaying(true);
    }
  };

  /**
   * Pause audio playback
   */
  const pauseAudio = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      setIsPlaying(false);
    }
  };

  /**
   * Transcribe recorded audio
   */
  const transcribeAudio = async (blob: Blob) => {
    if (!blob) return;

    setIsTranscribing(true);

    try {
      const result = await voiceService.transcribeAudio(blob, language);

      toast({
        title: 'Transcription Complete',
        description: `"${result.transcription}" (${Math.round(result.confidence * 100)}% confidence)`,
        status: 'success',
        duration: 4000,
        isClosable: true,
      });

      if (onTranscriptionComplete) {
        onTranscriptionComplete(result.transcription, result.confidence);
      }
    } catch (error) {
      toast({
        title: 'Transcription Failed',
        description: error instanceof Error ? error.message : 'Unknown error',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsTranscribing(false);
    }
  };

  /**
   * Reset to start new recording
   */
  const reset = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingState('idle');
    setRecordingDuration(0);
    setIsPlaying(false);
    audioElementRef.current = null;
  };

  const progressPercentage = (recordingDuration / maxDuration) * 100;

  return (
    <Box>
      <VStack spacing={4} align="stretch">
        {/* Recording Controls */}
        <HStack justify="center" spacing={4}>
          {recordingState === 'idle' && (
            <Tooltip label="Start Recording">
              <IconButton
                aria-label="Start recording"
                icon={<FaMicrophone />}
                colorScheme="red"
                size="lg"
                isRound
                onClick={startRecording}
                isDisabled={disabled}
              />
            </Tooltip>
          )}

          {recordingState === 'recording' && (
            <Tooltip label="Stop Recording">
              <IconButton
                aria-label="Stop recording"
                icon={<FaStop />}
                colorScheme="red"
                size="lg"
                isRound
                onClick={stopRecording}
              />
            </Tooltip>
          )}

          {recordingState === 'completed' && (
            <>
              <Tooltip label={isPlaying ? 'Pause' : 'Play'}>
                <IconButton
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  icon={isPlaying ? <FaPause /> : <FaPlay />}
                  colorScheme="blue"
                  size="lg"
                  isRound
                  onClick={isPlaying ? pauseAudio : playAudio}
                />
              </Tooltip>

              <Button
                colorScheme="green"
                onClick={() => audioBlob && transcribeAudio(audioBlob)}
                isLoading={isTranscribing}
                loadingText="Transcribing..."
                isDisabled={!audioBlob}
              >
                Transcribe
              </Button>

              <Button onClick={reset} variant="outline">
                New Recording
              </Button>
            </>
          )}
        </HStack>

        {/* Recording Progress */}
        {recordingState === 'recording' && (
          <Box>
            <HStack justify="space-between" mb={2}>
              <Text fontSize="sm" fontWeight="medium">
                Recording...
              </Text>
              <Text fontSize="sm" color="gray.600">
                {recordingDuration}s / {maxDuration}s
              </Text>
            </HStack>
            <Progress
              value={progressPercentage}
              size="sm"
              colorScheme="red"
              hasStripe
              isAnimated
            />
          </Box>
        )}

        {/* Completed State Info */}
        {recordingState === 'completed' && (
          <Text fontSize="sm" color="gray.600" textAlign="center">
            Recording duration: {recordingDuration}s
          </Text>
        )}
      </VStack>
    </Box>
  );
};

export default VoiceInput;
