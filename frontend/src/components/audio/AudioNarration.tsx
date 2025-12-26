/**
 * AudioNarration Component
 * Component for playing text-to-speech audio narration
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  IconButton,
  HStack,
  Text,
  Progress,
  Tooltip,
  useToast,
  VStack,
} from '@chakra-ui/react';
import { FaPlay, FaPause, FaStop, FaVolumeUp } from 'react-icons/fa';

export interface AudioNarrationProps {
  /** Audio URL or blob to play */
  audioSrc?: string | Blob;
  /** Text to narrate (for display) */
  text?: string;
  /** Auto-play on mount */
  autoPlay?: boolean;
  /** Show playback controls */
  showControls?: boolean;
  /** Callback when playback starts */
  onPlaybackStart?: () => void;
  /** Callback when playback ends */
  onPlaybackEnd?: () => void;
  /** Callback on playback error */
  onError?: (error: Error) => void;
}

type PlaybackState = 'idle' | 'playing' | 'paused' | 'stopped';

/**
 * Audio narration component with playback controls
 */
export const AudioNarration: React.FC<AudioNarrationProps> = ({
  audioSrc,
  text,
  autoPlay = false,
  showControls = true,
  onPlaybackStart,
  onPlaybackEnd,
  onError,
}) => {
  const toast = useToast();

  // State
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [audioUrl, setAudioUrl] = useState<string>('');

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // Convert Blob to URL if needed
  useEffect(() => {
    if (audioSrc instanceof Blob) {
      const url = URL.createObjectURL(audioSrc);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (audioSrc) {
      setAudioUrl(audioSrc);
    }
  }, [audioSrc]);

  // Setup audio element
  useEffect(() => {
    if (!audioUrl) return;

    const audio = new Audio(audioUrl);
    audioRef.current = audio;

    // Event listeners
    audio.addEventListener('loadedmetadata', () => {
      setDuration(audio.duration);
    });

    audio.addEventListener('timeupdate', () => {
      setCurrentTime(audio.currentTime);
    });

    audio.addEventListener('play', () => {
      setPlaybackState('playing');
      if (onPlaybackStart) {
        onPlaybackStart();
      }
    });

    audio.addEventListener('pause', () => {
      setPlaybackState('paused');
    });

    audio.addEventListener('ended', () => {
      setPlaybackState('stopped');
      setCurrentTime(0);
      if (onPlaybackEnd) {
        onPlaybackEnd();
      }
    });

    audio.addEventListener('error', (e) => {
      const error = new Error('Failed to load audio');
      toast({
        title: 'Audio Error',
        description: 'Failed to load or play audio',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });

      if (onError) {
        onError(error);
      }
    });

    // Auto-play if enabled
    if (autoPlay) {
      audio.play().catch((error) => {
        console.error('Auto-play failed:', error);
      });
    }

    // Cleanup
    return () => {
      audio.pause();
      audio.src = '';
      audioRef.current = null;
    };
  }, [audioUrl, autoPlay, onPlaybackStart, onPlaybackEnd, onError, toast]);

  /**
   * Play audio
   */
  const play = async () => {
    if (!audioRef.current) return;

    try {
      await audioRef.current.play();
    } catch (error) {
      console.error('Play failed:', error);
      toast({
        title: 'Playback Error',
        description: 'Failed to play audio',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  /**
   * Pause audio
   */
  const pause = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
  };

  /**
   * Stop audio and reset to beginning
   */
  const stop = () => {
    if (!audioRef.current) return;
    audioRef.current.pause();
    audioRef.current.currentTime = 0;
    setCurrentTime(0);
    setPlaybackState('stopped');
  };

  /**
   * Seek to specific time
   */
  const seek = (time: number) => {
    if (!audioRef.current) return;
    audioRef.current.currentTime = time;
    setCurrentTime(time);
  };

  /**
   * Toggle play/pause
   */
  const togglePlayPause = () => {
    if (playbackState === 'playing') {
      pause();
    } else {
      play();
    }
  };

  /**
   * Format time as MM:SS
   */
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!audioUrl) {
    return null;
  }

  return (
    <Box>
      <VStack spacing={3} align="stretch">
        {/* Text Display */}
        {text && (
          <Box
            p={3}
            bg="gray.50"
            borderRadius="md"
            border="1px solid"
            borderColor="gray.200"
          >
            <HStack spacing={2} mb={2}>
              <FaVolumeUp color="gray.500" />
              <Text fontSize="xs" fontWeight="medium" color="gray.600">
                NARRATION
              </Text>
            </HStack>
            <Text fontSize="md" color="gray.800">
              {text}
            </Text>
          </Box>
        )}

        {/* Playback Controls */}
        {showControls && (
          <Box>
            <HStack justify="space-between" mb={2}>
              <HStack spacing={2}>
                <Tooltip label={playbackState === 'playing' ? 'Pause' : 'Play'}>
                  <IconButton
                    aria-label={playbackState === 'playing' ? 'Pause' : 'Play'}
                    icon={playbackState === 'playing' ? <FaPause /> : <FaPlay />}
                    size="sm"
                    colorScheme="blue"
                    onClick={togglePlayPause}
                  />
                </Tooltip>

                <Tooltip label="Stop">
                  <IconButton
                    aria-label="Stop"
                    icon={<FaStop />}
                    size="sm"
                    variant="outline"
                    onClick={stop}
                    isDisabled={playbackState === 'idle' || playbackState === 'stopped'}
                  />
                </Tooltip>

                <Text fontSize="sm" color="gray.600" minW="80px">
                  {formatTime(currentTime)} / {formatTime(duration)}
                </Text>
              </HStack>
            </HStack>

            {/* Progress Bar */}
            <Progress
              value={progressPercentage}
              size="sm"
              colorScheme="blue"
              borderRadius="full"
              cursor="pointer"
              onClick={(e) => {
                if (!audioRef.current) return;
                const rect = e.currentTarget.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const percentage = x / rect.width;
                const newTime = percentage * duration;
                seek(newTime);
              }}
            />
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default AudioNarration;
