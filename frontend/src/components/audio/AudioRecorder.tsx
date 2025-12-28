/**
 * Audio Recorder Component
 * Records narration audio for storybooks with playback and upload
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  IconButton,
  Progress,
  Alert,
  AlertIcon,
  AlertDescription,
  useColorModeValue,
  useToast,
  Tooltip,
} from '@chakra-ui/react';
import {
  FiMic,
  FiPlay,
  FiPause,
  FiStopCircle,
  FiTrash2,
  FiUpload,
} from 'react-icons/fi';
import { useUploadNarration } from '../../services/storybookService';

export interface AudioRecorderProps {
  /** Current storybook ID */
  storybookId: string;
  /** Callback when narration is uploaded successfully */
  onNarrationUploaded?: (narrationUrl: string, duration: number) => void;
  /** Maximum recording duration in seconds */
  maxDuration?: number;
  /** Whether upload is in progress */
  isUploading?: boolean;
}

type RecordingState = 'idle' | 'recording' | 'paused' | 'completed';

export const AudioRecorder: React.FC<AudioRecorderProps> = ({
  storybookId,
  onNarrationUploaded,
  maxDuration = 300, // 5 minutes default
  isUploading = false,
}) => {
  const [recordingState, setRecordingState] = useState<RecordingState>('idle');
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [audioBlob, setAudioBlob] = useState<Blob | null>(null);
  const [audioUrl, setAudioUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [permissionGranted, setPermissionGranted] = useState(false);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const timerIntervalRef = useRef<number | null>(null);
  const audioElementRef = useRef<HTMLAudioElement | null>(null);

  const toast = useToast();
  const uploadNarrationMutation = useUploadNarration();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const recordingColor = useColorModeValue('red.500', 'red.400');

  // Request microphone permission
  const requestMicrophonePermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      setPermissionGranted(true);
      stream.getTracks().forEach((track) => track.stop());
      return true;
    } catch (error) {
      toast({
        title: 'Microphone access denied',
        description: 'Please allow microphone access to record narration',
        status: 'error',
        duration: 5000,
      });
      return false;
    }
  };

  // Start recording
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const mediaRecorder = new MediaRecorder(stream, {
        mimeType: 'audio/webm;codecs=opus',
      });
      mediaRecorderRef.current = mediaRecorder;
      audioChunksRef.current = [];

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = () => {
        const blob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        setAudioBlob(blob);
        const url = URL.createObjectURL(blob);
        setAudioUrl(url);
        setRecordingState('completed');

        // Stop all tracks
        if (mediaStreamRef.current) {
          mediaStreamRef.current.getTracks().forEach((track) => track.stop());
          mediaStreamRef.current = null;
        }
      };

      mediaRecorder.start();
      setRecordingState('recording');
      setRecordingDuration(0);

      // Start timer
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => {
          const newDuration = prev + 1;
          if (newDuration >= maxDuration) {
            stopRecording();
          }
          return newDuration;
        });
      }, 1000);

      toast({
        title: 'Recording started',
        description: 'Speak clearly into your microphone',
        status: 'info',
        duration: 2000,
      });
    } catch (error) {
      toast({
        title: 'Recording failed',
        description: error instanceof Error ? error.message : 'Failed to start recording',
        status: 'error',
        duration: 5000,
      });
    }
  };

  // Pause recording
  const pauseRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'recording') {
      mediaRecorderRef.current.pause();
      setRecordingState('paused');
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
  };

  // Resume recording
  const resumeRecording = () => {
    if (mediaRecorderRef.current && recordingState === 'paused') {
      mediaRecorderRef.current.resume();
      setRecordingState('recording');

      // Resume timer
      timerIntervalRef.current = setInterval(() => {
        setRecordingDuration((prev) => {
          const newDuration = prev + 1;
          if (newDuration >= maxDuration) {
            stopRecording();
          }
          return newDuration;
        });
      }, 1000);
    }
  };

  // Stop recording
  const stopRecording = () => {
    if (mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
        timerIntervalRef.current = null;
      }
    }
  };

  // Play audio
  const playAudio = () => {
    if (audioUrl && audioElementRef.current) {
      audioElementRef.current.play();
      setIsPlaying(true);
    }
  };

  // Pause audio
  const pauseAudio = () => {
    if (audioElementRef.current) {
      audioElementRef.current.pause();
      setIsPlaying(false);
    }
  };

  // Reset recording
  const resetRecording = () => {
    if (audioUrl) {
      URL.revokeObjectURL(audioUrl);
    }
    setAudioBlob(null);
    setAudioUrl(null);
    setRecordingState('idle');
    setRecordingDuration(0);
    setIsPlaying(false);
  };

  // Upload narration
  const handleUpload = async () => {
    if (!audioBlob) return;

    try {
      const audioFile = new File([audioBlob], 'narration.webm', { type: 'audio/webm' });

      const response = await uploadNarrationMutation.mutateAsync({
        storybookId,
        audioFile,
        duration: recordingDuration,
      });

      toast({
        title: 'Narration uploaded',
        description: 'Your narration has been added to the storybook',
        status: 'success',
        duration: 3000,
      });

      onNarrationUploaded?.(response.narration_url, response.narration_duration);
      resetRecording();
    } catch (error) {
      toast({
        title: 'Upload failed',
        description: error instanceof Error ? error.message : 'Failed to upload narration',
        status: 'error',
        duration: 5000,
      });
    }
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerIntervalRef.current) {
        clearInterval(timerIntervalRef.current);
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioUrl) {
        URL.revokeObjectURL(audioUrl);
      }
    };
  }, [audioUrl]);

  // Format duration
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLoading = uploadNarrationMutation.isPending || isUploading;

  return (
    <Box
      bg={bgColor}
      border="1px"
      borderColor={borderColor}
      borderRadius="md"
      p={4}
    >
      <VStack spacing={4} align="stretch">
        <HStack>
          <FiMic />
          <Text fontWeight="bold">Record Narration</Text>
        </HStack>

        {/* Recording Status */}
        {recordingState !== 'idle' && (
          <Box>
            <HStack justify="space-between" mb={2}>
              <Text fontSize="sm">
                {recordingState === 'recording' && (
                  <Text as="span" color={recordingColor} fontWeight="bold">
                    ● Recording...
                  </Text>
                )}
                {recordingState === 'paused' && 'Paused'}
                {recordingState === 'completed' && 'Recording complete'}
              </Text>
              <Text fontSize="sm" fontWeight="bold">
                {formatDuration(recordingDuration)} / {formatDuration(maxDuration)}
              </Text>
            </HStack>
            <Progress
              value={(recordingDuration / maxDuration) * 100}
              colorScheme={recordingState === 'recording' ? 'red' : 'blue'}
              size="sm"
              borderRadius="md"
            />
          </Box>
        )}

        {/* Audio Element for Playback */}
        {audioUrl && (
          <audio
            ref={audioElementRef}
            src={audioUrl}
            onEnded={() => setIsPlaying(false)}
            style={{ display: 'none' }}
          />
        )}

        {/* Controls */}
        <HStack spacing={2}>
          {recordingState === 'idle' && (
            <Button
              leftIcon={<FiMic />}
              colorScheme="red"
              onClick={() => {
                if (permissionGranted) {
                  startRecording();
                } else {
                  requestMicrophonePermission().then((granted) => {
                    if (granted) startRecording();
                  });
                }
              }}
              flex={1}
            >
              Start Recording
            </Button>
          )}

          {recordingState === 'recording' && (
            <>
              <Tooltip label="Pause">
                <IconButton
                  aria-label="Pause recording"
                  icon={<FiPause />}
                  onClick={pauseRecording}
                  colorScheme="yellow"
                />
              </Tooltip>
              <Tooltip label="Stop">
                <IconButton
                  aria-label="Stop recording"
                  icon={<FiStopCircle />}
                  onClick={stopRecording}
                  colorScheme="red"
                />
              </Tooltip>
            </>
          )}

          {recordingState === 'paused' && (
            <>
              <Tooltip label="Resume">
                <IconButton
                  aria-label="Resume recording"
                  icon={<FiMic />}
                  onClick={resumeRecording}
                  colorScheme="red"
                />
              </Tooltip>
              <Tooltip label="Stop">
                <IconButton
                  aria-label="Stop recording"
                  icon={<FiStopCircle />}
                  onClick={stopRecording}
                  colorScheme="red"
                />
              </Tooltip>
            </>
          )}

          {recordingState === 'completed' && (
            <>
              <Tooltip label={isPlaying ? 'Pause' : 'Play'}>
                <IconButton
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  icon={isPlaying ? <FiPause /> : <FiPlay />}
                  onClick={isPlaying ? pauseAudio : playAudio}
                  colorScheme="blue"
                />
              </Tooltip>
              <Tooltip label="Delete">
                <IconButton
                  aria-label="Delete recording"
                  icon={<FiTrash2 />}
                  onClick={resetRecording}
                  colorScheme="red"
                  variant="ghost"
                />
              </Tooltip>
              <Button
                leftIcon={<FiUpload />}
                colorScheme="green"
                onClick={handleUpload}
                isLoading={isLoading}
                loadingText="Uploading..."
                flex={1}
              >
                Upload Narration
              </Button>
            </>
          )}
        </HStack>

        {/* Info Alert */}
        <Alert status="info" fontSize="sm">
          <AlertIcon />
          <AlertDescription>
            Record your voice narration for the storybook. You can pause and resume during
            recording. Maximum duration: {formatDuration(maxDuration)}.
          </AlertDescription>
        </Alert>
      </VStack>
    </Box>
  );
};
