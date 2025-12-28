/**
 * StoryBook Preview Component
 * Full preview of assembled storybook with video playback and narration sync
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  IconButton,
  Slider,
  SliderTrack,
  SliderFilledTrack,
  SliderThumb,
  Badge,
  useColorModeValue,
  Tooltip,
} from '@chakra-ui/react';
import {
  FiPlay,
  FiPause,
  FiSkipBack,
  FiSkipForward,
  FiVolume2,
  FiVolumeX,
  FiMaximize,
} from 'react-icons/fi';
import { StoryBook, AssetType } from '../../../../shared/types';

export interface StoryBookPreviewProps {
  /** Storybook to preview */
  storybook: StoryBook;
  /** Auto-play on mount */
  autoPlay?: boolean;
  /** Show timeline controls */
  showControls?: boolean;
  /** Callback when playback ends */
  onPlaybackEnd?: () => void;
  /** Full screen mode */
  isFullScreen?: boolean;
  /** Toggle full screen */
  onToggleFullScreen?: () => void;
}

export const StoryBookPreview: React.FC<StoryBookPreviewProps> = ({
  storybook,
  autoPlay = false,
  showControls = true,
  onPlaybackEnd,
  isFullScreen = false,
  onToggleFullScreen,
}) => {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const bgColor = useColorModeValue('gray.900', 'gray.900');
  const controlsBg = useColorModeValue('rgba(0,0,0,0.7)', 'rgba(0,0,0,0.8)');

  const { timeline, narration_url, total_duration } = storybook;
  const segments = timeline?.segments || [];
  const currentSegment = segments[currentSegmentIndex];

  // Get asset for current segment
  const getCurrentAsset = () => {
    if (!currentSegment) return null;
    return storybook.assets?.find((a: any) => a.id === currentSegment.asset_id);
  };

  // Update playback position
  const updatePlayback = () => {
    if (!isPlaying) return;

    const newTime = currentTime + 0.016; // ~60fps

    // Check if we need to move to next segment
    if (currentSegment && newTime >= currentSegment.start_time + currentSegment.duration) {
      if (currentSegmentIndex < segments.length - 1) {
        setCurrentSegmentIndex((prev) => prev + 1);
        setCurrentTime(segments[currentSegmentIndex + 1].start_time);
      } else {
        // End of timeline
        setIsPlaying(false);
        setCurrentTime(0);
        setCurrentSegmentIndex(0);
        onPlaybackEnd?.();
        return;
      }
    } else {
      setCurrentTime(newTime);
    }

    animationFrameRef.current = requestAnimationFrame(updatePlayback);
  };

  // Play/pause toggle
  const togglePlayback = () => {
    if (isPlaying) {
      setIsPlaying(false);
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
      videoRef.current?.pause();
      audioRef.current?.pause();
    } else {
      setIsPlaying(true);
      videoRef.current?.play();
      audioRef.current?.play();
    }
  };

  // Seek to specific time
  const seekTo = (time: number) => {
    const clampedTime = Math.max(0, Math.min(time, total_duration || 0));
    setCurrentTime(clampedTime);

    // Find the appropriate segment
    const segmentIndex = segments.findIndex(
      (seg: any) => clampedTime >= seg.start_time && clampedTime < seg.start_time + seg.duration
    );
    if (segmentIndex !== -1) {
      setCurrentSegmentIndex(segmentIndex);
    }

    // Sync audio
    if (audioRef.current && narration_url) {
      audioRef.current.currentTime = clampedTime;
    }
  };

  // Skip to next segment
  const skipForward = () => {
    if (currentSegmentIndex < segments.length - 1) {
      const nextSegment = segments[currentSegmentIndex + 1];
      setCurrentSegmentIndex(currentSegmentIndex + 1);
      setCurrentTime(nextSegment.start_time);
    }
  };

  // Skip to previous segment
  const skipBackward = () => {
    if (currentSegmentIndex > 0) {
      const prevSegment = segments[currentSegmentIndex - 1];
      setCurrentSegmentIndex(currentSegmentIndex - 1);
      setCurrentTime(prevSegment.start_time);
    }
  };

  // Toggle mute
  const toggleMute = () => {
    setIsMuted(!isMuted);
    if (audioRef.current) {
      audioRef.current.muted = !isMuted;
    }
  };

  // Handle volume change
  const handleVolumeChange = (value: number) => {
    setVolume(value);
    if (audioRef.current) {
      audioRef.current.volume = value;
    }
  };

  // Start playback loop when playing
  useEffect(() => {
    if (isPlaying) {
      animationFrameRef.current = requestAnimationFrame(updatePlayback);
    }
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [isPlaying, currentTime, currentSegmentIndex]);

  // Sync audio with narration
  useEffect(() => {
    if (audioRef.current && narration_url) {
      audioRef.current.volume = isMuted ? 0 : volume;
      audioRef.current.currentTime = currentTime;
      if (isPlaying) {
        audioRef.current.play();
      } else {
        audioRef.current.pause();
      }
    }
  }, [narration_url, currentTime, isPlaying, volume, isMuted]);

  // Format time display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const currentAsset = getCurrentAsset();

  return (
    <Box
      ref={containerRef}
      bg={bgColor}
      borderRadius={isFullScreen ? '0' : 'md'}
      overflow="hidden"
      position="relative"
      w="full"
      h={isFullScreen ? '100vh' : 'auto'}
    >
      <VStack spacing={0} align="stretch">
        {/* Video/Image Display */}
        <Box
          position="relative"
          w="full"
          h={isFullScreen ? 'calc(100vh - 120px)' : '500px'}
          bg="black"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          {currentAsset && currentAsset.asset_type === AssetType.VIDEO && (
            <video
              ref={videoRef}
              src={currentAsset.asset_url}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'contain',
              }}
            />
          )}

          {currentAsset &&
            (currentAsset.asset_type === AssetType.IMAGE ||
              currentAsset.asset_type === AssetType.TRANSITION_IMAGE) && (
              <img
                src={currentAsset.asset_url}
                alt={currentAsset.title || 'Story image'}
                style={{
                  width: '100%',
                  height: '100%',
                  objectFit: 'contain',
                }}
              />
            )}

          {/* Segment info overlay */}
          {currentAsset && (
            <Box
              position="absolute"
              top={4}
              left={4}
              bg={controlsBg}
              px={3}
              py={2}
              borderRadius="md"
            >
              <VStack align="start" spacing={1}>
                <Text color="white" fontSize="sm" fontWeight="bold">
                  {currentAsset.title || 'Untitled'}
                </Text>
                <HStack>
                  <Badge colorScheme="blue" size="sm">
                    {currentSegmentIndex + 1} / {segments.length}
                  </Badge>
                </HStack>
              </VStack>
            </Box>
          )}

          {/* Full screen toggle */}
          {onToggleFullScreen && (
            <Tooltip label={isFullScreen ? 'Exit fullscreen' : 'Fullscreen'}>
              <IconButton
                aria-label="Toggle fullscreen"
                icon={<FiMaximize />}
                position="absolute"
                top={4}
                right={4}
                onClick={onToggleFullScreen}
                colorScheme="whiteAlpha"
                variant="solid"
                size="sm"
              />
            </Tooltip>
          )}
        </Box>

        {/* Audio narration (hidden) */}
        {narration_url && (
          <audio ref={audioRef} src={narration_url} style={{ display: 'none' }} />
        )}

        {/* Controls */}
        {showControls && (
          <Box bg={controlsBg} p={4}>
            <VStack spacing={3}>
              {/* Progress bar */}
              <HStack w="full" spacing={3}>
                <Text color="white" fontSize="sm" minW="50px">
                  {formatTime(currentTime)}
                </Text>
                <Slider
                  value={currentTime}
                  min={0}
                  max={total_duration || 0}
                  onChange={seekTo}
                  flex={1}
                >
                  <SliderTrack bg="gray.600">
                    <SliderFilledTrack bg="blue.500" />
                  </SliderTrack>
                  <SliderThumb boxSize={4} />
                </Slider>
                <Text color="white" fontSize="sm" minW="50px" textAlign="right">
                  {formatTime(total_duration || 0)}
                </Text>
              </HStack>

              {/* Playback controls */}
              <HStack justify="space-between" w="full">
                <HStack spacing={2}>
                  <Tooltip label="Previous segment">
                    <IconButton
                      aria-label="Previous"
                      icon={<FiSkipBack />}
                      onClick={skipBackward}
                      isDisabled={currentSegmentIndex === 0}
                      colorScheme="whiteAlpha"
                      variant="ghost"
                    />
                  </Tooltip>

                  <Tooltip label={isPlaying ? 'Pause' : 'Play'}>
                    <IconButton
                      aria-label={isPlaying ? 'Pause' : 'Play'}
                      icon={isPlaying ? <FiPause /> : <FiPlay />}
                      onClick={togglePlayback}
                      size="lg"
                      colorScheme="blue"
                      borderRadius="full"
                    />
                  </Tooltip>

                  <Tooltip label="Next segment">
                    <IconButton
                      aria-label="Next"
                      icon={<FiSkipForward />}
                      onClick={skipForward}
                      isDisabled={currentSegmentIndex >= segments.length - 1}
                      colorScheme="whiteAlpha"
                      variant="ghost"
                    />
                  </Tooltip>
                </HStack>

                {/* Volume control */}
                <HStack spacing={2} w="200px">
                  <IconButton
                    aria-label="Toggle mute"
                    icon={isMuted ? <FiVolumeX /> : <FiVolume2 />}
                    onClick={toggleMute}
                    size="sm"
                    colorScheme="whiteAlpha"
                    variant="ghost"
                  />
                  <Slider
                    value={isMuted ? 0 : volume}
                    min={0}
                    max={1}
                    step={0.1}
                    onChange={handleVolumeChange}
                    flex={1}
                  >
                    <SliderTrack bg="gray.600">
                      <SliderFilledTrack bg="white" />
                    </SliderTrack>
                    <SliderThumb boxSize={3} />
                  </Slider>
                </HStack>
              </HStack>
            </VStack>
          </Box>
        )}
      </VStack>
    </Box>
  );
};
