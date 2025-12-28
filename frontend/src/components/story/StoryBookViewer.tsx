/**
 * StoryBook Viewer Component
 * Libber-facing storybook viewer with contribution highlighting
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
  FiStar,
} from 'react-icons/fi';
import { StoryBook, AssetType } from '../../../../shared/types';

export interface ContributionMarker {
  timestamp: number; // seconds
  word: string;
  blankPosition: number;
  isSelected: boolean;
}

export interface StoryBookViewerProps {
  /** Storybook to view */
  storybook: StoryBook;
  /** Libber's contributions with timestamps */
  contributions?: ContributionMarker[];
  /** Highlight contributions during playback */
  highlightContributions?: boolean;
  /** Auto-play on mount */
  autoPlay?: boolean;
  /** Callback when contribution marker is reached */
  onContributionReached?: (contribution: ContributionMarker) => void;
}

export const StoryBookViewer: React.FC<StoryBookViewerProps> = ({
  storybook,
  contributions = [],
  highlightContributions = true,
  autoPlay = false,
  onContributionReached,
}) => {
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [currentTime, setCurrentTime] = useState(0);
  const [currentSegmentIndex, setCurrentSegmentIndex] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [activeContribution, setActiveContribution] = useState<ContributionMarker | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const animationFrameRef = useRef<number | null>(null);

  const bgColor = useColorModeValue('gray.900', 'gray.900');
  const controlsBg = useColorModeValue('rgba(0,0,0,0.7)', 'rgba(0,0,0,0.8)');
  const contributionHighlight = useColorModeValue('yellow.400', 'yellow.300');

  const { timeline, narration_url, total_duration } = storybook;
  const segments = timeline?.segments || [];
  const currentSegment = segments[currentSegmentIndex];

  // Get asset for current segment
  const getCurrentAsset = () => {
    if (!currentSegment) return null;
    return storybook.assets?.find((a: any) => a.id === currentSegment.asset_id);
  };

  // Check if current time matches a contribution
  const checkContributions = (time: number) => {
    if (!highlightContributions || contributions.length === 0) return;

    const activeContrib = contributions.find(
      (c) => Math.abs(c.timestamp - time) < 0.5 // Within 0.5 seconds
    );

    if (activeContrib && activeContrib !== activeContribution) {
      setActiveContribution(activeContrib);
      onContributionReached?.(activeContrib);

      // Clear after 3 seconds
      setTimeout(() => setActiveContribution(null), 3000);
    }
  };

  // Update playback position
  const updatePlayback = () => {
    if (!isPlaying) return;

    const newTime = currentTime + 0.016;

    // Check for contributions
    checkContributions(newTime);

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

    const segmentIndex = segments.findIndex(
      (seg: any) => clampedTime >= seg.start_time && clampedTime < seg.start_time + seg.duration
    );
    if (segmentIndex !== -1) {
      setCurrentSegmentIndex(segmentIndex);
    }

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
    <Box bg={bgColor} borderRadius="md" overflow="hidden" w="full">
      <VStack spacing={0} align="stretch">
        {/* Video/Image Display */}
        <Box
          position="relative"
          w="full"
          h="500px"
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

          {/* Contribution highlight overlay */}
          {activeContribution && highlightContributions && (
            <Box
              position="absolute"
              top="50%"
              left="50%"
              transform="translate(-50%, -50%)"
              bg={contributionHighlight}
              color="black"
              px={6}
              py={4}
              borderRadius="lg"
              fontSize="2xl"
              fontWeight="bold"
              boxShadow="2xl"
              animation="pulse 0.5s ease-in-out"
            >
              <HStack spacing={2}>
                <FiStar />
                <Text>Your word: "{activeContribution.word}"</Text>
              </HStack>
            </Box>
          )}

          {/* Segment info */}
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
                <Badge colorScheme="blue" size="sm">
                  {currentSegmentIndex + 1} / {segments.length}
                </Badge>
              </VStack>
            </Box>
          )}

          {/* Contributions count */}
          {contributions.length > 0 && (
            <Box
              position="absolute"
              top={4}
              right={4}
              bg={controlsBg}
              px={3}
              py={2}
              borderRadius="md"
            >
              <HStack spacing={2}>
                <FiStar color="gold" />
                <Text color="white" fontSize="sm" fontWeight="bold">
                  {contributions.filter((c) => c.isSelected).length} contributions
                </Text>
              </HStack>
            </Box>
          )}
        </Box>

        {/* Audio narration (hidden) */}
        {narration_url && (
          <audio ref={audioRef} src={narration_url} style={{ display: 'none' }} />
        )}

        {/* Controls */}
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

            {/* Contribution markers */}
            {contributions.length > 0 && (
              <Box w="full" position="relative" h="20px" bg="gray.700" borderRadius="md">
                {contributions.map((contrib, idx) => {
                  const position = (contrib.timestamp / (total_duration || 1)) * 100;
                  return (
                    <Tooltip key={idx} label={`Your word: "${contrib.word}"`}>
                      <Box
                        position="absolute"
                        left={`${position}%`}
                        top="50%"
                        transform="translate(-50%, -50%)"
                        w="8px"
                        h="8px"
                        borderRadius="full"
                        bg={contrib.isSelected ? 'yellow.400' : 'gray.500'}
                        cursor="pointer"
                        onClick={() => seekTo(contrib.timestamp)}
                        _hover={{ transform: 'translate(-50%, -50%) scale(1.5)' }}
                        transition="transform 0.2s"
                      />
                    </Tooltip>
                  );
                })}
              </Box>
            )}
          </VStack>
        </Box>
      </VStack>
    </Box>
  );
};
