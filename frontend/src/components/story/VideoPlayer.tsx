/**
 * Video Player Component
 * Plays AI-generated cartoon videos with full controls
 */
import React, { useRef, useState, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  IconButton,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  Text,
  Tooltip,
  useColorModeValue,
} from '@chakra-ui/react';
import {
  FiPlay,
  FiPause,
  FiVolume2,
  FiVolumeX,
  FiMaximize,
  FiMinimize,
} from 'react-icons/fi';
import { formatVideoDuration } from '../../../../shared/types';

export interface VideoPlayerProps {
  /** CDN URL of the video to play */
  videoUrl: string;
  /** Video title/description */
  title?: string;
  /** Poster image URL (thumbnail) */
  posterUrl?: string;
  /** Auto-play on mount */
  autoPlay?: boolean;
  /** Loop the video */
  loop?: boolean;
  /** Callback when video starts playing */
  onPlay?: () => void;
  /** Callback when video is paused */
  onPause?: () => void;
  /** Callback when video ends */
  onEnded?: () => void;
  /** Callback on playback error */
  onError?: (error: Event) => void;
}

/**
 * Video player with custom controls for Libber videos
 */
export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  videoUrl,
  title,
  posterUrl,
  autoPlay = false,
  loop = false,
  onPlay,
  onPause,
  onEnded,
  onError,
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  // Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // UI colors
  const bgColor = useColorModeValue('black', 'gray.900');
  const controlsBg = useColorModeValue('blackAlpha.700', 'blackAlpha.800');
  const sliderColor = useColorModeValue('brand.500', 'brand.400');

  // Play/Pause toggle
  const togglePlay = () => {
    if (!videoRef.current) return;

    if (isPlaying) {
      videoRef.current.pause();
    } else {
      videoRef.current.play();
    }
  };

  // Volume control
  const handleVolumeChange = (value: number) => {
    if (!videoRef.current) return;

    setVolume(value);
    videoRef.current.volume = value;
    setIsMuted(value === 0);
  };

  // Mute toggle
  const toggleMute = () => {
    if (!videoRef.current) return;

    const newMuted = !isMuted;
    setIsMuted(newMuted);
    videoRef.current.muted = newMuted;

    if (newMuted) {
      videoRef.current.volume = 0;
    } else {
      videoRef.current.volume = volume;
    }
  };

  // Seek to time
  const handleSeek = (value: number) => {
    if (!videoRef.current) return;

    videoRef.current.currentTime = value;
    setCurrentTime(value);
  };

  // Fullscreen toggle
  const toggleFullscreen = async () => {
    if (!videoRef.current) return;

    try {
      if (!isFullscreen) {
        if (videoRef.current.requestFullscreen) {
          await videoRef.current.requestFullscreen();
        }
      } else {
        if (document.exitFullscreen) {
          await document.exitFullscreen();
        }
      }
    } catch (error) {
      console.error('Fullscreen error:', error);
    }
  };

  // Video event handlers
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handlePlay = () => {
      setIsPlaying(true);
      onPlay?.();
    };

    const handlePause = () => {
      setIsPlaying(false);
      onPause?.();
    };

    const handleTimeUpdate = () => {
      setCurrentTime(video.currentTime);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
    };

    const handleEnded = () => {
      setIsPlaying(false);
      onEnded?.();
    };

    const handleError = (e: Event) => {
      console.error('Video playback error:', e);
      onError?.(e);
    };

    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    // Add event listeners
    video.addEventListener('play', handlePlay);
    video.addEventListener('pause', handlePause);
    video.addEventListener('timeupdate', handleTimeUpdate);
    video.addEventListener('loadedmetadata', handleLoadedMetadata);
    video.addEventListener('ended', handleEnded);
    video.addEventListener('error', handleError);
    document.addEventListener('fullscreenchange', handleFullscreenChange);

    // Cleanup
    return () => {
      video.removeEventListener('play', handlePlay);
      video.removeEventListener('pause', handlePause);
      video.removeEventListener('timeupdate', handleTimeUpdate);
      video.removeEventListener('loadedmetadata', handleLoadedMetadata);
      video.removeEventListener('ended', handleEnded);
      video.removeEventListener('error', handleError);
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, [onPlay, onPause, onEnded, onError]);

  return (
    <Box
      position="relative"
      borderRadius="lg"
      overflow="hidden"
      bg={bgColor}
      boxShadow="xl"
      maxW="800px"
      mx="auto"
    >
      <VStack spacing={0} align="stretch">
        {/* Video Element */}
        <Box position="relative">
          <video
            ref={videoRef}
            src={videoUrl}
            poster={posterUrl}
            autoPlay={autoPlay}
            loop={loop}
            playsInline
            style={{
              width: '100%',
              height: 'auto',
              display: 'block',
            }}
            onClick={togglePlay}
          />

          {/* Title Overlay */}
          {title && (
            <Box
              position="absolute"
              top={4}
              left={4}
              right={4}
              bg={controlsBg}
              px={3}
              py={2}
              borderRadius="md"
            >
              <Text color="white" fontSize="sm" fontWeight="semibold">
                {title}
              </Text>
            </Box>
          )}
        </Box>

        {/* Controls */}
        <Box bg={controlsBg} px={4} py={3}>
          <VStack spacing={3}>
            {/* Progress Slider */}
            <Box width="100%">
              <Slider
                aria-label="video-progress"
                value={currentTime}
                min={0}
                max={duration || 100}
                step={0.1}
                onChange={handleSeek}
                colorScheme="brand"
              >
                <SliderTrack bg="whiteAlpha.300">
                  <SliderFilledTrack bg={sliderColor} />
                </SliderTrack>
                <SliderThumb boxSize={3} />
              </Slider>

              {/* Time Display */}
              <HStack justify="space-between" mt={1}>
                <Text color="white" fontSize="xs">
                  {formatVideoDuration(Math.floor(currentTime))}
                </Text>
                <Text color="white" fontSize="xs">
                  {formatVideoDuration(Math.floor(duration))}
                </Text>
              </HStack>
            </Box>

            {/* Control Buttons */}
            <HStack justify="space-between" width="100%">
              {/* Play/Pause */}
              <HStack spacing={2}>
                <Tooltip label={isPlaying ? 'Pause' : 'Play'}>
                  <IconButton
                    aria-label={isPlaying ? 'Pause' : 'Play'}
                    icon={isPlaying ? <FiPause /> : <FiPlay />}
                    onClick={togglePlay}
                    colorScheme="brand"
                    variant="ghost"
                    color="white"
                    size="md"
                  />
                </Tooltip>
              </HStack>

              {/* Volume Controls */}
              <HStack spacing={2} flex={1} maxW="200px">
                <Tooltip label={isMuted ? 'Unmute' : 'Mute'}>
                  <IconButton
                    aria-label={isMuted ? 'Unmute' : 'Mute'}
                    icon={isMuted ? <FiVolumeX /> : <FiVolume2 />}
                    onClick={toggleMute}
                    variant="ghost"
                    color="white"
                    size="sm"
                  />
                </Tooltip>

                <Slider
                  aria-label="volume"
                  value={isMuted ? 0 : volume}
                  min={0}
                  max={1}
                  step={0.1}
                  onChange={handleVolumeChange}
                  colorScheme="brand"
                  size="sm"
                >
                  <SliderTrack bg="whiteAlpha.300">
                    <SliderFilledTrack bg={sliderColor} />
                  </SliderTrack>
                  <SliderThumb boxSize={2} />
                </Slider>
              </HStack>

              {/* Fullscreen */}
              <Tooltip label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}>
                <IconButton
                  aria-label={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
                  icon={isFullscreen ? <FiMinimize /> : <FiMaximize />}
                  onClick={toggleFullscreen}
                  variant="ghost"
                  color="white"
                  size="sm"
                />
              </Tooltip>
            </HStack>
          </VStack>
        </Box>
      </VStack>
    </Box>
  );
};

export default VideoPlayer;
