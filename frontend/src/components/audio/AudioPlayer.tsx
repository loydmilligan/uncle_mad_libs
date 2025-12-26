/**
 * AudioPlayer Component
 * Generic audio player component with full playback controls
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  IconButton,
  HStack,
  VStack,
  Text,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  Tooltip,
  useToast,
} from '@chakra-ui/react';
import {
  FaPlay,
  FaPause,
  FaStop,
  FaVolumeUp,
  FaVolumeDown,
  FaVolumeMute,
  FaForward,
  FaBackward,
} from 'react-icons/fa';

export interface AudioPlayerProps {
  /** Audio source URL or Blob */
  src?: string | Blob;
  /** Title to display */
  title?: string;
  /** Show volume control */
  showVolumeControl?: boolean;
  /** Show skip controls */
  showSkipControls?: boolean;
  /** Skip duration in seconds */
  skipDuration?: number;
  /** Auto-play on mount */
  autoPlay?: boolean;
  /** Loop playback */
  loop?: boolean;
  /** Callback when playback starts */
  onPlay?: () => void;
  /** Callback when playback pauses */
  onPause?: () => void;
  /** Callback when playback ends */
  onEnd?: () => void;
  /** Callback on time update */
  onTimeUpdate?: (currentTime: number, duration: number) => void;
  /** Callback on error */
  onError?: (error: Error) => void;
}

type PlaybackState = 'idle' | 'playing' | 'paused' | 'stopped';

/**
 * Full-featured audio player component
 */
export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  src,
  title,
  showVolumeControl = true,
  showSkipControls = true,
  skipDuration = 10,
  autoPlay = false,
  loop = false,
  onPlay,
  onPause,
  onEnd,
  onTimeUpdate,
  onError,
}) => {
  const toast = useToast();

  // State
  const [playbackState, setPlaybackState] = useState<PlaybackState>('idle');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [audioUrl, setAudioUrl] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);

  // Refs
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const previousVolumeRef = useRef<number>(1);

  // Convert Blob to URL if needed
  useEffect(() => {
    if (src instanceof Blob) {
      const url = URL.createObjectURL(src);
      setAudioUrl(url);
      return () => URL.revokeObjectURL(url);
    } else if (src) {
      setAudioUrl(src);
    }
  }, [src]);

  // Setup audio element
  useEffect(() => {
    if (!audioUrl) return;

    const audio = new Audio(audioUrl);
    audioRef.current = audio;
    audio.loop = loop;
    audio.volume = volume;

    setIsLoading(true);

    // Event listeners
    const handleLoadedMetadata = () => {
      setDuration(audio.duration);
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);
      if (onTimeUpdate) {
        onTimeUpdate(audio.currentTime, audio.duration);
      }
    };

    const handlePlay = () => {
      setPlaybackState('playing');
      if (onPlay) {
        onPlay();
      }
    };

    const handlePause = () => {
      setPlaybackState('paused');
      if (onPause) {
        onPause();
      }
    };

    const handleEnded = () => {
      setPlaybackState('stopped');
      if (!loop) {
        setCurrentTime(0);
      }
      if (onEnd) {
        onEnd();
      }
    };

    const handleError = () => {
      setIsLoading(false);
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
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('play', handlePlay);
    audio.addEventListener('pause', handlePause);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    // Auto-play if enabled
    if (autoPlay) {
      audio.play().catch((error) => {
        console.error('Auto-play failed:', error);
      });
    }

    // Cleanup
    return () => {
      audio.pause();
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('play', handlePlay);
      audio.removeEventListener('pause', handlePause);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.src = '';
      audioRef.current = null;
    };
  }, [audioUrl, autoPlay, loop, volume, onPlay, onPause, onEnd, onTimeUpdate, onError, toast]);

  /**
   * Play audio
   */
  const play = async () => {
    if (!audioRef.current) return;

    try {
      await audioRef.current.play();
    } catch (error) {
      console.error('Play failed:', error);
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
   * Stop audio and reset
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
    audioRef.current.currentTime = Math.max(0, Math.min(time, duration));
  };

  /**
   * Skip forward
   */
  const skipForward = () => {
    seek(currentTime + skipDuration);
  };

  /**
   * Skip backward
   */
  const skipBackward = () => {
    seek(currentTime - skipDuration);
  };

  /**
   * Toggle mute
   */
  const toggleMute = () => {
    if (!audioRef.current) return;

    if (isMuted) {
      audioRef.current.volume = previousVolumeRef.current;
      setVolume(previousVolumeRef.current);
      setIsMuted(false);
    } else {
      previousVolumeRef.current = volume;
      audioRef.current.volume = 0;
      setVolume(0);
      setIsMuted(true);
    }
  };

  /**
   * Change volume
   */
  const changeVolume = (newVolume: number) => {
    if (!audioRef.current) return;
    const vol = Math.max(0, Math.min(1, newVolume));
    audioRef.current.volume = vol;
    setVolume(vol);
    setIsMuted(vol === 0);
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

  /**
   * Get volume icon
   */
  const getVolumeIcon = () => {
    if (isMuted || volume === 0) return FaVolumeMute;
    if (volume < 0.5) return FaVolumeDown;
    return FaVolumeUp;
  };

  if (!audioUrl) {
    return null;
  }

  const VolumeIcon = getVolumeIcon();

  return (
    <Box p={4} bg="white" borderRadius="md" boxShadow="sm" border="1px solid" borderColor="gray.200">
      <VStack spacing={4} align="stretch">
        {/* Title */}
        {title && (
          <Text fontSize="md" fontWeight="bold" color="gray.800">
            {title}
          </Text>
        )}

        {/* Time Slider */}
        <Box>
          <Slider
            aria-label="audio-progress"
            value={currentTime}
            min={0}
            max={duration || 100}
            onChange={seek}
            isDisabled={isLoading}
          >
            <SliderTrack bg="gray.200">
              <SliderFilledTrack bg="blue.500" />
            </SliderTrack>
            <SliderThumb boxSize={3} />
          </Slider>

          <HStack justify="space-between" mt={1}>
            <Text fontSize="xs" color="gray.600">
              {formatTime(currentTime)}
            </Text>
            <Text fontSize="xs" color="gray.600">
              {formatTime(duration)}
            </Text>
          </HStack>
        </Box>

        {/* Controls */}
        <HStack justify="center" spacing={2}>
          {/* Skip Backward */}
          {showSkipControls && (
            <Tooltip label={`Back ${skipDuration}s`}>
              <IconButton
                aria-label="Skip backward"
                icon={<FaBackward />}
                size="sm"
                variant="ghost"
                onClick={skipBackward}
                isDisabled={isLoading}
              />
            </Tooltip>
          )}

          {/* Play/Pause */}
          <Tooltip label={playbackState === 'playing' ? 'Pause' : 'Play'}>
            <IconButton
              aria-label={playbackState === 'playing' ? 'Pause' : 'Play'}
              icon={playbackState === 'playing' ? <FaPause /> : <FaPlay />}
              colorScheme="blue"
              size="md"
              isRound
              onClick={togglePlayPause}
              isLoading={isLoading}
            />
          </Tooltip>

          {/* Stop */}
          <Tooltip label="Stop">
            <IconButton
              aria-label="Stop"
              icon={<FaStop />}
              size="sm"
              variant="ghost"
              onClick={stop}
              isDisabled={isLoading || playbackState === 'idle'}
            />
          </Tooltip>

          {/* Skip Forward */}
          {showSkipControls && (
            <Tooltip label={`Forward ${skipDuration}s`}>
              <IconButton
                aria-label="Skip forward"
                icon={<FaForward />}
                size="sm"
                variant="ghost"
                onClick={skipForward}
                isDisabled={isLoading}
              />
            </Tooltip>
          )}

          {/* Volume Control */}
          {showVolumeControl && (
            <HStack spacing={2} ml={4} minW="120px">
              <IconButton
                aria-label="Toggle mute"
                icon={<VolumeIcon />}
                size="sm"
                variant="ghost"
                onClick={toggleMute}
              />
              <Slider
                aria-label="volume"
                value={volume}
                min={0}
                max={1}
                step={0.01}
                onChange={changeVolume}
                w="80px"
              >
                <SliderTrack bg="gray.200">
                  <SliderFilledTrack bg="blue.500" />
                </SliderTrack>
                <SliderThumb boxSize={2} />
              </Slider>
            </HStack>
          )}
        </HStack>
      </VStack>
    </Box>
  );
};

export default AudioPlayer;
