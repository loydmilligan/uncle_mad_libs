/**
 * View Video Page
 * Displays a single video with context (word, blank type, story)
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  VStack,
  HStack,
  Text,
  Button,
  Badge,
  Spinner,
  Center,
  useToast,
  useColorModeValue,
  Divider,
  Icon,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
} from '@chakra-ui/react';
import {
  FiArrowLeft,
  FiShare2,
  FiDownload,
  FiCalendar,
  FiClock,
} from 'react-icons/fi';
import { VideoPlayer } from '../../components/story/VideoPlayer';
import { VideoGenerationProgress } from '../../components/story/VideoGenerationProgress';
import { videoService } from '../../services/videoService';
import { useVideoStore } from '../../store/videoStore';
import {
  VideoDetails,
  VideoGenerationStatus,
  getVideoStatusText,
  getVideoProgressColor,
} from '../../../../shared/types';

/**
 * View Video Page - Shows video with full context
 */
export const ViewVideoPage: React.FC = () => {
  const { videoId } = useParams<{ videoId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  // State
  const [video, setVideo] = useState<VideoDetails | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Store
  const setCurrentVideo = useVideoStore((state) => state.setCurrentVideo);

  // UI colors
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const textColor = useColorModeValue('gray.600', 'gray.400');

  // Load video on mount
  useEffect(() => {
    if (videoId) {
      loadVideo(videoId);
    }
  }, [videoId]);

  const loadVideo = async (id: string) => {
    try {
      setIsLoading(true);
      setError(null);

      const videoData = await videoService.getVideo(id);
      setVideo(videoData);
      setCurrentVideo(videoData);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load video';
      setError(errorMsg);

      toast({
        title: 'Error',
        description: errorMsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleVideoComplete = () => {
    // Reload video to get updated CDN URL
    if (videoId) {
      loadVideo(videoId);
    }
  };

  const handleShare = () => {
    const url = window.location.href;
    navigator.clipboard.writeText(url);

    toast({
      title: 'Link Copied!',
      description: 'Video link copied to clipboard',
      status: 'success',
      duration: 3000,
      isClosable: true,
    });
  };

  const handleDownload = () => {
    if (video?.cdnUrl) {
      window.open(video.cdnUrl, '_blank');
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading video...</Text>
        </VStack>
      </Center>
    );
  }

  // Error state
  if (error || !video) {
    return (
      <Container maxW="container.md" py={8}>
        <VStack spacing={6}>
          <Text fontSize="xl" color="red.500">
            {error || 'Video not found'}
          </Text>
          <Button leftIcon={<FiArrowLeft />} onClick={() => navigate('/libber/videos')}>
            Back to Videos
          </Button>
        </VStack>
      </Container>
    );
  }

  const statusColor = getVideoProgressColor(video.status);
  const statusText = getVideoStatusText(video.status);

  return (
    <Container maxW="container.xl" py={8}>
      <VStack spacing={8} align="stretch">
        {/* Breadcrumb Navigation */}
        <Breadcrumb fontSize="sm" color={textColor}>
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate('/libber/dashboard')}>
              Dashboard
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbLink onClick={() => navigate('/libber/videos')}>
              My Videos
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem isCurrentPage>
            <BreadcrumbLink>Video #{video.id.slice(0, 8)}</BreadcrumbLink>
          </BreadcrumbItem>
        </Breadcrumb>

        {/* Header */}
        <HStack justify="space-between" flexWrap="wrap" gap={4}>
          <VStack align="start" spacing={2}>
            <HStack spacing={3}>
              <Text fontSize="2xl" fontWeight="bold">
                Your Cartoon Video
              </Text>
              <Badge colorScheme={statusColor} fontSize="md" px={3} py={1}>
                {video.status}
              </Badge>
            </HStack>

            {video.word && (
              <HStack spacing={2} color={textColor}>
                <Text>Word:</Text>
                <Text fontWeight="semibold" color="brand.500" fontSize="lg">
                  {video.word}
                </Text>
                {video.blankType && (
                  <Badge colorScheme="purple">{video.blankType}</Badge>
                )}
              </HStack>
            )}
          </VStack>

          <HStack spacing={3}>
            <Button
              leftIcon={<FiArrowLeft />}
              variant="ghost"
              onClick={() => navigate('/libber/videos')}
            >
              Back to Videos
            </Button>

            {video.status === VideoGenerationStatus.COMPLETED && (
              <>
                <Button
                  leftIcon={<FiShare2 />}
                  variant="outline"
                  onClick={handleShare}
                >
                  Share
                </Button>
                <Button
                  leftIcon={<FiDownload />}
                  colorScheme="brand"
                  onClick={handleDownload}
                >
                  Download
                </Button>
              </>
            )}
          </HStack>
        </HStack>

        <Divider />

        {/* Video Player or Progress */}
        {video.status === VideoGenerationStatus.COMPLETED && video.cdnUrl ? (
          <Box>
            <VideoPlayer
              videoUrl={video.cdnUrl}
              title={`Your word: ${video.word || 'Video'}`}
              autoPlay={false}
              loop={true}
            />
          </Box>
        ) : (
          <VideoGenerationProgress
            videoId={video.id}
            word={video.word}
            blankType={video.blankType}
            autoStart={true}
            onComplete={handleVideoComplete}
            showRetryButton={true}
          />
        )}

        {/* Video Details */}
        <Box
          p={6}
          bg={bgColor}
          borderRadius="lg"
          border="1px solid"
          borderColor={borderColor}
        >
          <VStack spacing={4} align="stretch">
            <Text fontSize="xl" fontWeight="semibold">
              Video Details
            </Text>

            <Divider />

            <HStack spacing={8} flexWrap="wrap">
              <VStack align="start" spacing={1}>
                <HStack spacing={2} color={textColor}>
                  <Icon as={FiCalendar} />
                  <Text fontSize="sm">Created</Text>
                </HStack>
                <Text fontWeight="medium">
                  {new Date(video.createdAt).toLocaleDateString('en-US', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                  })}
                </Text>
              </VStack>

              {video.durationSeconds !== undefined && (
                <VStack align="start" spacing={1}>
                  <HStack spacing={2} color={textColor}>
                    <Icon as={FiClock} />
                    <Text fontSize="sm">Duration</Text>
                  </HStack>
                  <Text fontWeight="medium">{video.durationSeconds} seconds</Text>
                </VStack>
              )}

              <VStack align="start" spacing={1}>
                <Text fontSize="sm" color={textColor}>
                  Status
                </Text>
                <HStack spacing={2}>
                  <Badge colorScheme={statusColor}>{video.status}</Badge>
                  <Text fontWeight="medium">{statusText}</Text>
                </HStack>
              </VStack>
            </HStack>

            {video.runwayTaskId && (
              <>
                <Divider />
                <VStack align="start" spacing={1}>
                  <Text fontSize="sm" color={textColor}>
                    Generation Task ID
                  </Text>
                  <Text fontSize="xs" fontFamily="mono" color={textColor}>
                    {video.runwayTaskId}
                  </Text>
                </VStack>
              </>
            )}

            {video.errorMessage && (
              <>
                <Divider />
                <Box
                  p={4}
                  bg="red.50"
                  borderRadius="md"
                  border="1px solid"
                  borderColor="red.200"
                >
                  <VStack align="start" spacing={2}>
                    <Text fontWeight="semibold" color="red.700">
                      Error
                    </Text>
                    <Text fontSize="sm" color="red.600">
                      {video.errorMessage}
                    </Text>
                  </VStack>
                </Box>
              </>
            )}

            {video.status === VideoGenerationStatus.COMPLETED &&
              video.processingCompletedAt && (
                <>
                  <Divider />
                  <VStack align="start" spacing={1}>
                    <Text fontSize="sm" color={textColor}>
                      Completed At
                    </Text>
                    <Text fontWeight="medium">
                      {new Date(video.processingCompletedAt).toLocaleString()}
                    </Text>
                  </VStack>
                </>
              )}
          </VStack>
        </Box>

        {/* Story Context (if available) */}
        {video.word && (
          <Box
            p={6}
            bg={bgColor}
            borderRadius="lg"
            border="1px solid"
            borderColor={borderColor}
          >
            <VStack spacing={4} align="stretch">
              <Text fontSize="xl" fontWeight="semibold">
                About This Video
              </Text>

              <Divider />

              <Text color={textColor}>
                This personalized cartoon was generated based on your word submission{' '}
                <Text as="span" fontWeight="bold" color="brand.500">
                  "{video.word}"
                </Text>
                {video.blankType && (
                  <>
                    {' '}
                    as a <Text as="span" fontWeight="semibold">{video.blankType}</Text>
                  </>
                )}
                . The video brings your creative contribution to life in a fun, animated
                style!
              </Text>

              <Text fontSize="sm" color={textColor}>
                Videos are powered by AI and customized just for you. Each animation is
                unique and created based on the context of your word and the story.
              </Text>
            </VStack>
          </Box>
        )}
      </VStack>
    </Container>
  );
};

export default ViewVideoPage;
