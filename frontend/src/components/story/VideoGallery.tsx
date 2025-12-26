/**
 * Video Gallery Component
 * Displays a grid of video thumbnails with filtering and playback
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  SimpleGrid,
  Text,
  Image,
  Badge,
  Button,
  Select,
  Center,
  Spinner,
  Icon,
  useColorModeValue,
  useDisclosure,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
} from '@chakra-ui/react';
import {
  FiPlay,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
  FiFilter,
} from 'react-icons/fi';
import {
  VideoListItem,
  VideoGenerationStatus,
  formatVideoDuration,
  getVideoProgressColor,
} from '../../../../shared/types';
import { VideoPlayer } from './VideoPlayer';
import { VideoGenerationProgress } from './VideoGenerationProgress';

export interface VideoGalleryProps {
  /** List of videos to display */
  videos: VideoListItem[];
  /** Loading state */
  isLoading?: boolean;
  /** Show filters */
  showFilters?: boolean;
  /** Callback when video is selected for playback */
  onVideoSelect?: (videoId: string) => void;
  /** Show video count */
  showCount?: boolean;
  /** Empty state message */
  emptyMessage?: string;
}

/**
 * Gallery view for Libber's videos
 */
export const VideoGallery: React.FC<VideoGalleryProps> = ({
  videos,
  isLoading = false,
  showFilters = true,
  onVideoSelect,
  showCount = true,
  emptyMessage = 'No videos yet',
}) => {
  // State
  const [statusFilter, setStatusFilter] = useState<VideoGenerationStatus | 'all'>(
    'all'
  );
  const [selectedVideo, setSelectedVideo] = useState<VideoListItem | null>(null);

  // Modal for video playback
  const { isOpen, onOpen, onClose } = useDisclosure();

  // UI colors
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  // Filter videos by status
  const filteredVideos =
    statusFilter === 'all'
      ? videos
      : videos.filter((video) => video.status === statusFilter);

  // Handle video card click
  const handleVideoClick = (video: VideoListItem) => {
    setSelectedVideo(video);
    onVideoSelect?.(video.id);

    if (video.status === VideoGenerationStatus.COMPLETED && video.cdnUrl) {
      onOpen();
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <Center minH="300px">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading videos...</Text>
        </VStack>
      </Center>
    );
  }

  return (
    <Box>
      <VStack spacing={6} align="stretch">
        {/* Header with filters */}
        {(showFilters || showCount) && (
          <HStack justify="space-between" flexWrap="wrap" gap={4}>
            {showCount && (
              <Text fontSize="lg" fontWeight="semibold">
                {filteredVideos.length} {filteredVideos.length === 1 ? 'Video' : 'Videos'}
              </Text>
            )}

            {showFilters && (
              <HStack spacing={2}>
                <Icon as={FiFilter} color="gray.500" />
                <Select
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as VideoGenerationStatus | 'all')
                  }
                  maxW="200px"
                  size="sm"
                >
                  <option value="all">All Videos</option>
                  <option value={VideoGenerationStatus.COMPLETED}>Ready</option>
                  <option value={VideoGenerationStatus.PROCESSING}>Processing</option>
                  <option value={VideoGenerationStatus.PENDING}>Pending</option>
                  <option value={VideoGenerationStatus.FAILED}>Failed</option>
                </Select>
              </HStack>
            )}
          </HStack>
        )}

        {/* Video Grid */}
        {filteredVideos.length === 0 ? (
          <Center
            minH="300px"
            p={8}
            bg={bgColor}
            borderRadius="lg"
            border="1px solid"
            borderColor={borderColor}
          >
            <VStack spacing={3}>
              <Icon as={FiPlay} boxSize={12} color="gray.400" />
              <Text fontSize="lg" color="gray.600">
                {emptyMessage}
              </Text>
              <Text fontSize="sm" color="gray.500">
                Videos will appear here as they're generated
              </Text>
            </VStack>
          </Center>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
            {filteredVideos.map((video) => (
              <VideoCard
                key={video.id}
                video={video}
                onClick={() => handleVideoClick(video)}
                bgColor={bgColor}
                borderColor={borderColor}
                hoverBg={hoverBg}
              />
            ))}
          </SimpleGrid>
        )}
      </VStack>

      {/* Video Playback Modal */}
      {selectedVideo && selectedVideo.cdnUrl && (
        <Modal isOpen={isOpen} onClose={onClose} size="4xl" isCentered>
          <ModalOverlay />
          <ModalContent bg="transparent" boxShadow="none">
            <ModalHeader color="white">Your Cartoon Video</ModalHeader>
            <ModalCloseButton color="white" />
            <ModalBody pb={6}>
              <VideoPlayer
                videoUrl={selectedVideo.cdnUrl}
                title={`Video #${selectedVideo.id.slice(0, 8)}`}
                autoPlay={true}
                loop={true}
              />
            </ModalBody>
          </ModalContent>
        </Modal>
      )}
    </Box>
  );
};

/**
 * Individual video card component
 */
interface VideoCardProps {
  video: VideoListItem;
  onClick: () => void;
  bgColor: string;
  borderColor: string;
  hoverBg: string;
}

const VideoCard: React.FC<VideoCardProps> = ({
  video,
  onClick,
  bgColor,
  borderColor,
  hoverBg,
}) => {
  const statusColor = getVideoProgressColor(video.status);

  return (
    <Box
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      overflow="hidden"
      cursor="pointer"
      onClick={onClick}
      transition="all 0.2s"
      _hover={{
        bg: hoverBg,
        transform: 'translateY(-2px)',
        boxShadow: 'lg',
      }}
    >
      <VStack spacing={0} align="stretch">
        {/* Thumbnail */}
        <Box
          position="relative"
          bg="gray.900"
          aspectRatio={16 / 9}
          overflow="hidden"
        >
          {video.cdnUrl ? (
            <video
              src={video.cdnUrl}
              poster={video.cdnUrl.replace('.mp4', '.jpg')}
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <Center h="100%" bg="gray.700">
              <Icon as={FiClock} boxSize={12} color="gray.500" />
            </Center>
          )}

          {/* Status Badge Overlay */}
          <Box position="absolute" top={3} right={3}>
            <Badge colorScheme={statusColor} fontSize="xs" px={2} py={1}>
              {video.status}
            </Badge>
          </Box>

          {/* Play Icon Overlay */}
          {video.status === VideoGenerationStatus.COMPLETED && (
            <Center
              position="absolute"
              top={0}
              left={0}
              right={0}
              bottom={0}
              bg="blackAlpha.400"
              opacity={0}
              transition="opacity 0.2s"
              _groupHover={{ opacity: 1 }}
            >
              <Icon as={FiPlay} boxSize={16} color="white" />
            </Center>
          )}
        </Box>

        {/* Info */}
        <Box p={4}>
          <VStack spacing={2} align="stretch">
            <HStack justify="space-between">
              <HStack spacing={2}>
                {video.status === VideoGenerationStatus.COMPLETED && (
                  <Icon as={FiCheckCircle} color="green.500" />
                )}
                {video.status === VideoGenerationStatus.PROCESSING && (
                  <Spinner size="sm" color="blue.500" />
                )}
                {video.status === VideoGenerationStatus.FAILED && (
                  <Icon as={FiAlertCircle} color="red.500" />
                )}
                {video.status === VideoGenerationStatus.PENDING && (
                  <Icon as={FiClock} color="gray.500" />
                )}

                <Text fontSize="sm" fontWeight="medium">
                  {video.status === VideoGenerationStatus.COMPLETED
                    ? 'Ready to watch'
                    : video.status === VideoGenerationStatus.PROCESSING
                    ? 'Generating...'
                    : video.status === VideoGenerationStatus.FAILED
                    ? 'Generation failed'
                    : 'Waiting to start'}
                </Text>
              </HStack>

              {video.durationSeconds !== undefined && (
                <Text fontSize="xs" color="gray.600">
                  {formatVideoDuration(video.durationSeconds)}
                </Text>
              )}
            </HStack>

            <Text fontSize="xs" color="gray.500">
              Created: {new Date(video.createdAt).toLocaleDateString()}
            </Text>

            {video.status === VideoGenerationStatus.COMPLETED && (
              <Button size="sm" colorScheme="brand" leftIcon={<FiPlay />}>
                Watch Video
              </Button>
            )}
          </VStack>
        </Box>
      </VStack>
    </Box>
  );
};

export default VideoGallery;
