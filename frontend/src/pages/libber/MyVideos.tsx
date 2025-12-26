/**
 * My Videos Page
 * Gallery page showing all of the Libber's AI-generated videos
 */
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  VStack,
  HStack,
  Text,
  Button,
  Select,
  Icon,
  useToast,
  useColorModeValue,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Badge,
  Center,
  Spinner,
} from '@chakra-ui/react';
import { FiArrowLeft, FiRefreshCw, FiVideo } from 'react-icons/fi';
import { VideoGallery } from '../../components/story/VideoGallery';
import { videoService } from '../../services/videoService';
import { useVideoStore } from '../../store/videoStore';
import {
  VideoListItem,
  VideoGenerationStatus,
} from '../../../../shared/types';

/**
 * My Videos Page - Gallery of all Libber's videos
 */
export const MyVideosPage: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  // State
  const [allVideos, setAllVideos] = useState<VideoListItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedTab, setSelectedTab] = useState(0);

  // Store
  const setVideos = useVideoStore((state) => state.setVideos);
  const hasProcessingVideos = useVideoStore((state) =>
    state.videos.some(
      (v) =>
        v.status === VideoGenerationStatus.PROCESSING ||
        v.status === VideoGenerationStatus.PENDING
    )
  );

  // UI colors
  const bgColor = useColorModeValue('gray.50', 'gray.900');
  const textColor = useColorModeValue('gray.600', 'gray.400');

  // Load videos on mount
  useEffect(() => {
    loadVideos();
  }, []);

  // Auto-refresh if processing videos exist
  useEffect(() => {
    if (hasProcessingVideos) {
      const interval = setInterval(() => {
        loadVideos(true); // Silent refresh
      }, 30000); // Refresh every 30 seconds

      return () => clearInterval(interval);
    }
  }, [hasProcessingVideos]);

  const loadVideos = async (silent: boolean = false) => {
    try {
      if (!silent) {
        setIsLoading(true);
      }

      const response = await videoService.getLibberVideos();
      const videos = response.videos || [];

      setAllVideos(videos);
      setVideos(videos);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to load videos';

      if (!silent) {
        toast({
          title: 'Error',
          description: errorMsg,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      }
    } finally {
      if (!silent) {
        setIsLoading(false);
      }
    }
  };

  const handleRefresh = () => {
    loadVideos();

    toast({
      title: 'Refreshing',
      description: 'Loading latest videos...',
      status: 'info',
      duration: 2000,
      isClosable: true,
    });
  };

  const handleVideoSelect = (videoId: string) => {
    navigate(`/libber/videos/${videoId}`);
  };

  // Filter videos by status
  const readyVideos = allVideos.filter(
    (v) => v.status === VideoGenerationStatus.COMPLETED
  );
  const processingVideos = allVideos.filter(
    (v) =>
      v.status === VideoGenerationStatus.PROCESSING ||
      v.status === VideoGenerationStatus.PENDING
  );
  const failedVideos = allVideos.filter(
    (v) => v.status === VideoGenerationStatus.FAILED
  );

  // Loading state
  if (isLoading) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading your videos...</Text>
        </VStack>
      </Center>
    );
  }

  return (
    <Box bg={bgColor} minH="100vh">
      <Container maxW="container.xl" py={8}>
        <VStack spacing={8} align="stretch">
          {/* Breadcrumb Navigation */}
          <Breadcrumb fontSize="sm" color={textColor}>
            <BreadcrumbItem>
              <BreadcrumbLink onClick={() => navigate('/libber/dashboard')}>
                Dashboard
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbItem isCurrentPage>
              <BreadcrumbLink>My Videos</BreadcrumbLink>
            </BreadcrumbItem>
          </Breadcrumb>

          {/* Header */}
          <HStack justify="space-between" flexWrap="wrap" gap={4}>
            <VStack align="start" spacing={2}>
              <HStack spacing={3}>
                <Icon as={FiVideo} boxSize={8} color="brand.500" />
                <Text fontSize="3xl" fontWeight="bold">
                  My Videos
                </Text>
              </HStack>
              <Text color={textColor}>
                View all your personalized AI-generated cartoon videos
              </Text>
            </VStack>

            <HStack spacing={3}>
              <Button
                leftIcon={<FiRefreshCw />}
                variant="outline"
                onClick={handleRefresh}
                isLoading={isLoading}
              >
                Refresh
              </Button>
              <Button
                leftIcon={<FiArrowLeft />}
                variant="ghost"
                onClick={() => navigate('/libber/dashboard')}
              >
                Back to Dashboard
              </Button>
            </HStack>
          </HStack>

          {/* Stats */}
          <HStack spacing={4} flexWrap="wrap">
            <Box
              px={4}
              py={2}
              bg={useColorModeValue('white', 'gray.800')}
              borderRadius="md"
              border="1px solid"
              borderColor={useColorModeValue('gray.200', 'gray.600')}
            >
              <HStack spacing={2}>
                <Text fontSize="sm" color={textColor}>
                  Total Videos:
                </Text>
                <Badge colorScheme="brand" fontSize="md">
                  {allVideos.length}
                </Badge>
              </HStack>
            </Box>

            <Box
              px={4}
              py={2}
              bg={useColorModeValue('white', 'gray.800')}
              borderRadius="md"
              border="1px solid"
              borderColor={useColorModeValue('gray.200', 'gray.600')}
            >
              <HStack spacing={2}>
                <Text fontSize="sm" color={textColor}>
                  Ready to Watch:
                </Text>
                <Badge colorScheme="green" fontSize="md">
                  {readyVideos.length}
                </Badge>
              </HStack>
            </Box>

            {processingVideos.length > 0 && (
              <Box
                px={4}
                py={2}
                bg={useColorModeValue('white', 'gray.800')}
                borderRadius="md"
                border="1px solid"
                borderColor={useColorModeValue('gray.200', 'gray.600')}
              >
                <HStack spacing={2}>
                  <Text fontSize="sm" color={textColor}>
                    Processing:
                  </Text>
                  <Badge colorScheme="blue" fontSize="md">
                    {processingVideos.length}
                  </Badge>
                </HStack>
              </Box>
            )}
          </HStack>

          {/* Tabs for filtering */}
          <Tabs
            index={selectedTab}
            onChange={setSelectedTab}
            colorScheme="brand"
            variant="enclosed"
          >
            <TabList>
              <Tab>
                All Videos
                <Badge ml={2} colorScheme="gray">
                  {allVideos.length}
                </Badge>
              </Tab>
              <Tab>
                Ready to Watch
                <Badge ml={2} colorScheme="green">
                  {readyVideos.length}
                </Badge>
              </Tab>
              {processingVideos.length > 0 && (
                <Tab>
                  Processing
                  <Badge ml={2} colorScheme="blue">
                    {processingVideos.length}
                  </Badge>
                </Tab>
              )}
              {failedVideos.length > 0 && (
                <Tab>
                  Failed
                  <Badge ml={2} colorScheme="red">
                    {failedVideos.length}
                  </Badge>
                </Tab>
              )}
            </TabList>

            <TabPanels>
              {/* All Videos */}
              <TabPanel px={0}>
                <VideoGallery
                  videos={allVideos}
                  isLoading={false}
                  showFilters={true}
                  onVideoSelect={handleVideoSelect}
                  showCount={false}
                  emptyMessage="No videos yet. Start creating words in learning sessions to generate videos!"
                />
              </TabPanel>

              {/* Ready Videos */}
              <TabPanel px={0}>
                <VideoGallery
                  videos={readyVideos}
                  isLoading={false}
                  showFilters={false}
                  onVideoSelect={handleVideoSelect}
                  showCount={false}
                  emptyMessage="No completed videos yet. Videos will appear here when they're ready to watch!"
                />
              </TabPanel>

              {/* Processing Videos */}
              {processingVideos.length > 0 && (
                <TabPanel px={0}>
                  <VideoGallery
                    videos={processingVideos}
                    isLoading={false}
                    showFilters={false}
                    onVideoSelect={handleVideoSelect}
                    showCount={false}
                    emptyMessage="No videos processing"
                  />
                </TabPanel>
              )}

              {/* Failed Videos */}
              {failedVideos.length > 0 && (
                <TabPanel px={0}>
                  <VideoGallery
                    videos={failedVideos}
                    isLoading={false}
                    showFilters={false}
                    onVideoSelect={handleVideoSelect}
                    showCount={false}
                    emptyMessage="No failed videos"
                  />
                </TabPanel>
              )}
            </TabPanels>
          </Tabs>

          {/* Info Banner */}
          {allVideos.length === 0 && (
            <Box
              p={6}
              bg={useColorModeValue('blue.50', 'blue.900')}
              borderRadius="lg"
              border="1px solid"
              borderColor={useColorModeValue('blue.200', 'blue.700')}
            >
              <VStack spacing={3} align="start">
                <Text fontWeight="semibold" color="blue.700">
                  How to Get Videos
                </Text>
                <Text fontSize="sm" color="blue.600">
                  Videos are automatically generated when you submit words in learning
                  sessions. Each word you contribute gets its own personalized cartoon
                  video!
                </Text>
                <Button
                  size="sm"
                  colorScheme="blue"
                  onClick={() => navigate('/libber/dashboard')}
                >
                  Start a Learning Session
                </Button>
              </VStack>
            </Box>
          )}

          {/* Auto-refresh notice */}
          {hasProcessingVideos && (
            <Box
              p={4}
              bg={useColorModeValue('yellow.50', 'yellow.900')}
              borderRadius="md"
              border="1px solid"
              borderColor={useColorModeValue('yellow.200', 'yellow.700')}
            >
              <HStack spacing={2}>
                <Spinner size="sm" color="yellow.500" />
                <Text fontSize="sm" color="yellow.700">
                  Videos are being generated. This page will auto-refresh every 30
                  seconds.
                </Text>
              </HStack>
            </Box>
          )}
        </VStack>
      </Container>
    </Box>
  );
};

export default MyVideosPage;
