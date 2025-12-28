/**
 * Timeline Editor Component
 * Drag-and-drop interface for arranging storybook assets on a timeline
 */
import React, { useRef, useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  IconButton,
  Tooltip,
  useColorModeValue,
  Badge,
  Image,
} from '@chakra-ui/react';
import {
  FiTrash2,
  FiClock,
  FiZoomIn,
  FiZoomOut,
} from 'react-icons/fi';
import { TimelineData, AssetType } from '../../../../shared/types';

export interface TimelineEditorProps {
  /** Timeline data to edit */
  timeline: TimelineData | null;
  /** Assets available for the timeline */
  assets: Array<{
    id: string;
    asset_type: AssetType;
    asset_url: string;
    thumbnail_url?: string;
    duration?: number;
    title?: string;
  }>;
  /** Callback when timeline is updated */
  onTimelineChange: (timeline: TimelineData) => void;
  /** Current playback position in seconds */
  currentPosition?: number;
  /** Callback when playback position changes */
  onSeek?: (position: number) => void;
  /** Whether timeline is being edited */
  isEditing?: boolean;
  /** Loading state */
  isLoading?: boolean;
}

export const TimelineEditor: React.FC<TimelineEditorProps> = ({
  timeline,
  assets,
  onTimelineChange,
  currentPosition = 0,
  onSeek,
  isEditing = true,
  isLoading = false,
}) => {
  const [zoom, setZoom] = useState(1);
  const [draggedSegment, setDraggedSegment] = useState<string | null>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const timelineRef = useRef<HTMLDivElement>(null);

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const trackBg = useColorModeValue('gray.100', 'gray.700');
  const segmentBg = useColorModeValue('blue.50', 'blue.900');
  const segmentBorder = useColorModeValue('blue.300', 'blue.600');
  const playheadColor = useColorModeValue('red.500', 'red.400');

  // Calculate pixel width for a given duration
  const getPixelWidth = (duration: number): number => {
    return duration * 100 * zoom; // 100px per second at zoom 1
  };

  // Calculate total timeline width
  const totalWidth = timeline ? getPixelWidth(timeline.total_duration) : 0;

  // Handle segment drag start
  const handleDragStart = (e: React.DragEvent, segmentId: string) => {
    if (!isEditing) return;
    setDraggedSegment(segmentId);
    e.dataTransfer.effectAllowed = 'move';
  };

  // Handle drag over
  const handleDragOver = (e: React.DragEvent, index: number) => {
    if (!isEditing) return;
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    setDragOverIndex(index);
  };

  // Handle drop
  const handleDrop = (e: React.DragEvent, targetIndex: number) => {
    if (!isEditing || !draggedSegment || !timeline) return;
    e.preventDefault();

    const segments = [...timeline.segments];
    const draggedIndex = segments.findIndex((s) => s.asset_id === draggedSegment);

    if (draggedIndex === -1) return;

    // Reorder segments
    const [removed] = segments.splice(draggedIndex, 1);
    segments.splice(targetIndex, 0, removed);

    // Recalculate start times
    let currentTime = 0;
    const updatedSegments = segments.map((segment) => {
      const startTime = currentTime;
      currentTime += segment.duration;
      return { ...segment, start_time: startTime };
    });

    onTimelineChange({
      segments: updatedSegments,
      total_duration: currentTime,
    });

    setDraggedSegment(null);
    setDragOverIndex(null);
  };

  // Remove segment
  const handleRemoveSegment = (assetId: string) => {
    if (!timeline) return;

    const segments = timeline.segments.filter((s: any) => s.asset_id !== assetId);

    // Recalculate start times
    let currentTime = 0;
    const updatedSegments = segments.map((segment) => {
      const startTime = currentTime;
      currentTime += segment.duration;
      return { ...segment, start_time: startTime };
    });

    onTimelineChange({
      segments: updatedSegments,
      total_duration: currentTime,
    });
  };

  // Update segment transition (for future use)
  // const handleTransitionChange = (
  //   assetId: string,
  //   transition: 'fade' | 'cut' | 'none'
  // ) => {
  //   if (!timeline) return;

  //   const updatedSegments = timeline.segments.map((segment) =>
  //     segment.asset_id === assetId ? { ...segment, transition } : segment
  //   );

  //   onTimelineChange({
  //     ...timeline,
  //     segments: updatedSegments,
  //   });
  // };

  // Handle timeline click for seeking
  const handleTimelineClick = (e: React.MouseEvent) => {
    if (!timelineRef.current || !timeline || !onSeek) return;

    const rect = timelineRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const seekTime = (clickX / totalWidth) * timeline.total_duration;

    onSeek(Math.max(0, Math.min(seekTime, timeline.total_duration)));
  };

  // Format time display
  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get asset info by ID
  const getAssetInfo = (assetId: string) => {
    return assets.find((a) => a.id === assetId);
  };

  if (isLoading) {
    return (
      <Box p={4} bg={bgColor} borderRadius="md" border="1px" borderColor={borderColor}>
        <Text>Loading timeline...</Text>
      </Box>
    );
  }

  if (!timeline || timeline.segments.length === 0) {
    return (
      <Box p={8} bg={bgColor} borderRadius="md" border="1px" borderColor={borderColor}>
        <VStack spacing={4}>
          <Text color="gray.500">No assets in timeline yet</Text>
          <Text fontSize="sm" color="gray.400">
            Drag assets from the library to start building your story
          </Text>
        </VStack>
      </Box>
    );
  }

  return (
    <VStack spacing={4} align="stretch">
      {/* Timeline Controls */}
      <HStack justify="space-between">
        <HStack spacing={2}>
          <Text fontWeight="bold">Timeline</Text>
          <Badge colorScheme="blue">{timeline.segments.length} segments</Badge>
          <Badge colorScheme="purple">{formatTime(timeline.total_duration)}</Badge>
        </HStack>

        <HStack spacing={2}>
          <Tooltip label="Zoom out">
            <IconButton
              aria-label="Zoom out"
              icon={<FiZoomOut />}
              size="sm"
              onClick={() => setZoom(Math.max(0.25, zoom - 0.25))}
              isDisabled={zoom <= 0.25}
            />
          </Tooltip>
          <Text fontSize="sm" minW="60px" textAlign="center">
            {Math.round(zoom * 100)}%
          </Text>
          <Tooltip label="Zoom in">
            <IconButton
              aria-label="Zoom in"
              icon={<FiZoomIn />}
              size="sm"
              onClick={() => setZoom(Math.min(4, zoom + 0.25))}
              isDisabled={zoom >= 4}
            />
          </Tooltip>
        </HStack>
      </HStack>

      {/* Timeline Track */}
      <Box
        position="relative"
        bg={trackBg}
        borderRadius="md"
        minH="120px"
        p={2}
        overflow="auto"
        onClick={handleTimelineClick}
        cursor={onSeek ? 'pointer' : 'default'}
        ref={timelineRef}
      >
        <HStack spacing={1} align="stretch" minH="100px">
          {timeline.segments.map((segment, index) => {
            const asset = getAssetInfo(segment.asset_id);
            const width = getPixelWidth(segment.duration);
            const isDragging = draggedSegment === segment.asset_id;
            const isDropTarget = dragOverIndex === index;

            return (
              <Box
                key={segment.asset_id}
                position="relative"
                width={`${width}px`}
                minW={`${width}px`}
                bg={segmentBg}
                border="2px"
                borderColor={isDropTarget ? 'blue.500' : segmentBorder}
                borderRadius="md"
                p={2}
                opacity={isDragging ? 0.5 : 1}
                draggable={isEditing}
                onDragStart={(e) => handleDragStart(e, segment.asset_id)}
                onDragOver={(e) => handleDragOver(e, index)}
                onDrop={(e) => handleDrop(e, index)}
                cursor={isEditing ? 'move' : 'default'}
                _hover={isEditing ? { borderColor: 'blue.500' } : {}}
              >
                {/* Segment content */}
                <VStack spacing={1} align="stretch" h="full">
                  {asset?.thumbnail_url && (
                    <Image
                      src={asset.thumbnail_url}
                      alt={asset.title || 'Asset'}
                      h="50px"
                      objectFit="cover"
                      borderRadius="sm"
                    />
                  )}
                  <Text fontSize="xs" fontWeight="bold" noOfLines={1}>
                    {asset?.title || 'Untitled'}
                  </Text>
                  <HStack fontSize="xs" justify="space-between">
                    <HStack spacing={1}>
                      <FiClock size={10} />
                      <Text>{formatTime(segment.duration)}</Text>
                    </HStack>
                    {isEditing && (
                      <IconButton
                        aria-label="Remove segment"
                        icon={<FiTrash2 />}
                        size="xs"
                        colorScheme="red"
                        variant="ghost"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRemoveSegment(segment.asset_id);
                        }}
                      />
                    )}
                  </HStack>
                </VStack>

                {/* Transition indicator */}
                {index < timeline.segments.length - 1 && segment.transition !== 'none' && (
                  <Box
                    position="absolute"
                    right="-4px"
                    top="50%"
                    transform="translateY(-50%)"
                    fontSize="xs"
                    bg="white"
                    px={1}
                    borderRadius="sm"
                    border="1px"
                    borderColor={borderColor}
                  >
                    {segment.transition}
                  </Box>
                )}
              </Box>
            );
          })}
        </HStack>

        {/* Playhead */}
        {onSeek && timeline.total_duration > 0 && (
          <Box
            position="absolute"
            top={0}
            left={`${(currentPosition / timeline.total_duration) * totalWidth}px`}
            w="2px"
            h="full"
            bg={playheadColor}
            pointerEvents="none"
            zIndex={10}
          >
            <Box
              position="absolute"
              top="-4px"
              left="-4px"
              w="10px"
              h="10px"
              bg={playheadColor}
              borderRadius="full"
            />
          </Box>
        )}
      </Box>

      {/* Time ruler */}
      <HStack spacing={4} fontSize="xs" color="gray.500" px={2}>
        <Text>0:00</Text>
        <Text ml="auto">{formatTime(timeline.total_duration)}</Text>
      </HStack>
    </VStack>
  );
};
