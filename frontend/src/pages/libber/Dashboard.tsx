/**
 * Libber Dashboard (T267)
 *
 * Child-friendly hub for learning sessions, videos, and storybooks.
 * Designed for ages 5-10 with large touch targets and minimal text.
 */
import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  SimpleGrid,
  Card,
  CardBody,
  Icon,
  Avatar,
  Flex,
  Badge,
  Skeleton,
  useColorModeValue,
  Image,
  AspectRatio,
  Circle,
} from '@chakra-ui/react';
import {
  FiPlay,
  FiBook,
  FiVideo,
  FiMessageCircle,
  FiStar,
  FiAward,
  FiZap,
  FiHeart,
} from 'react-icons/fi';
import { useAuthStore } from '../../store/authStore';
import { useLibberStats, Video, Storybook, useLibberStories } from '../../services/dashboardService';
import { StoryTimeline, StoryForTimeline, TimelineStep, TimelineStepType, TimelineStepStatus } from '../../components/story/StoryTimeline';

/**
 * Generate timeline steps based on story status for Libber view
 */
function generateLibberTimelineSteps(storyStatus: string): TimelineStep[] {
  const allSteps: TimelineStepType[] = [
    'story_created',
    'madlibized',
    'blanks_sent',
    'filling_blanks',
    'content_generated',
    'content_viewed',
    'uncle_review',
    'storybook_assembly',
    'published',
  ];

  const labels: Record<TimelineStepType, string> = {
    story_created: "Uncle Mat's Turn",
    madlibized: "Uncle Mat's Turn",
    blanks_sent: 'Ready!',
    filling_blanks: 'Your Turn!',
    content_generated: 'Video Ready',
    content_viewed: 'Watched',
    uncle_review: "Uncle Mat's Turn",
    storybook_assembly: "Uncle Mat's Turn",
    published: 'Storybook!',
  };

  // Map story status to timeline step - for Libber, active stories mean filling blanks
  const statusToStep: Record<string, TimelineStepType> = {
    'madlibized': 'blanks_sent',
    'active': 'filling_blanks',
    'in_progress': 'filling_blanks',
    'completed': 'content_generated',
  };

  const currentStep = statusToStep[storyStatus] || 'blanks_sent';
  const currentIndex = allSteps.indexOf(currentStep);

  return allSteps.map((type, index) => ({
    id: `step-${index}`,
    type,
    label: labels[type],
    status: (
      index < currentIndex
        ? 'complete'
        : index === currentIndex
          ? 'in_progress'
          : 'future'
    ) as TimelineStepStatus,
    timestamp:
      index <= currentIndex
        ? new Date(Date.now() - (currentIndex - index) * 86400000).toISOString()
        : undefined,
    hasNotification: index === currentIndex && type === 'filling_blanks',
    notificationSeen: false,
  }));
}

/**
 * Big action button for primary actions
 */
const BigActionButton: React.FC<{
  icon: React.ElementType;
  label: string;
  sublabel?: string;
  to: string;
  colorScheme?: string;
  isDisabled?: boolean;
}> = ({ icon, label, sublabel, to, colorScheme = 'purple', isDisabled = false }) => {
  const bgGradient = useColorModeValue(
    `linear(to-br, ${colorScheme}.400, ${colorScheme}.600)`,
    `linear(to-br, ${colorScheme}.500, ${colorScheme}.700)`
  );

  return (
    <Button
      as={Link}
      to={to}
      h="80px"
      w="100%"
      bgGradient={bgGradient}
      color="white"
      fontSize="xl"
      fontWeight="bold"
      borderRadius="xl"
      boxShadow="lg"
      isDisabled={isDisabled}
      _hover={{
        transform: 'scale(1.02)',
        boxShadow: 'xl',
      }}
      _active={{
        transform: 'scale(0.98)',
      }}
      transition="all 0.2s"
      leftIcon={<Icon as={icon} boxSize={8} />}
    >
      <VStack spacing={0} align="start">
        <Text>{label}</Text>
        {sublabel && (
          <Text fontSize="sm" fontWeight="normal" opacity={0.9}>
            {sublabel}
          </Text>
        )}
      </VStack>
    </Button>
  );
};

/**
 * Video thumbnail card
 */
const VideoCard: React.FC<{ video: Video }> = ({ video }) => {
  const navigate = useNavigate();

  return (
    <Card
      minW="200px"
      cursor="pointer"
      onClick={() => navigate(`/libber/videos/${video.id}`)}
      _hover={{ transform: 'scale(1.02)', shadow: 'lg' }}
      transition="all 0.2s"
      overflow="hidden"
    >
      <AspectRatio ratio={16 / 9}>
        <Image
          src={video.thumbnailUrl || '/placeholder-video.jpg'}
          alt={video.title}
          objectFit="cover"
          fallback={
            <Box bg="purple.100" display="flex" alignItems="center" justifyContent="center">
              <Icon as={FiVideo} boxSize={10} color="purple.400" />
            </Box>
          }
        />
      </AspectRatio>
      <CardBody p={3}>
        <Text fontWeight="medium" fontSize="sm" noOfLines={2}>
          {video.title}
        </Text>
      </CardBody>
    </Card>
  );
};

/**
 * Storybook card
 */
const StorybookCard: React.FC<{ storybook: Storybook }> = ({ storybook }) => {
  const navigate = useNavigate();

  return (
    <Card
      cursor="pointer"
      onClick={() => navigate(`/libber/storybooks/${storybook.id}`)}
      _hover={{ transform: 'scale(1.02)', shadow: 'lg' }}
      transition="all 0.2s"
      overflow="hidden"
    >
      <AspectRatio ratio={3 / 4}>
        <Image
          src={storybook.coverUrl || '/placeholder-book.jpg'}
          alt={storybook.title}
          objectFit="cover"
          fallback={
            <Box bg="orange.100" display="flex" alignItems="center" justifyContent="center">
              <Icon as={FiBook} boxSize={12} color="orange.400" />
            </Box>
          }
        />
      </AspectRatio>
      <CardBody p={3}>
        <Text fontWeight="medium" fontSize="sm" noOfLines={2}>
          {storybook.title}
        </Text>
        <Text fontSize="xs" color="gray.500">
          {storybook.pages} pages
        </Text>
      </CardBody>
    </Card>
  );
};

/**
 * Achievement badge
 */
const AchievementBadge: React.FC<{
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
}> = ({ icon, label, value, color }) => {
  return (
    <VStack spacing={1}>
      <Circle size="60px" bg={`${color}.100`} color={`${color}.500`}>
        <VStack spacing={0}>
          <Icon as={icon} boxSize={5} />
          <Text fontSize="sm" fontWeight="bold">
            {value}
          </Text>
        </VStack>
      </Circle>
      <Text fontSize="xs" color="gray.600" textAlign="center">
        {label}
      </Text>
    </VStack>
  );
};

/**
 * Educational content card for empty state
 */
const EducationalCard: React.FC<{
  title: string;
  description: string;
  example: string;
  color: string;
  icon: React.ElementType;
}> = ({ title, description, example, color, icon }) => {
  return (
    <Card
      minW="280px"
      bg={`${color}.50`}
      borderColor={`${color}.200`}
      borderWidth="2px"
    >
      <CardBody>
        <VStack spacing={3} align="start">
          <HStack>
            <Circle size="40px" bg={`${color}.100`}>
              <Icon as={icon} color={`${color}.500`} boxSize={5} />
            </Circle>
            <Heading size="md" color={`${color}.700`}>
              {title}
            </Heading>
          </HStack>
          <Text fontSize="md" color="gray.700">
            {description}
          </Text>
          <Box
            bg="white"
            px={4}
            py={2}
            borderRadius="lg"
            w="100%"
          >
            <Text fontSize="lg" fontWeight="medium" color={`${color}.600`}>
              {example}
            </Text>
          </Box>
        </VStack>
      </CardBody>
    </Card>
  );
};

/**
 * Empty state educational carousel
 */
const EducationalCarousel: React.FC = () => {
  const scrollContainerRef = React.useRef<HTMLDivElement>(null);
  const [showLeftArrow, setShowLeftArrow] = React.useState(false);
  const [showRightArrow, setShowRightArrow] = React.useState(true);

  const lessons = [
    {
      title: 'Nouns',
      description: 'Words for people, places, animals, and things!',
      example: 'dinosaur, castle, princess',
      color: 'blue',
      icon: FiStar,
    },
    {
      title: 'Verbs',
      description: 'Action words - things you can do!',
      example: 'run, jump, dance, fly',
      color: 'green',
      icon: FiZap,
    },
    {
      title: 'Adjectives',
      description: 'Describing words - how things look or feel!',
      example: 'sparkly, fluffy, gigantic',
      color: 'purple',
      icon: FiHeart,
    },
    {
      title: 'Rhymes',
      description: 'Words that sound alike at the end!',
      example: 'cat, hat, bat, mat',
      color: 'orange',
      icon: FiAward,
    },
  ];

  const updateArrows = () => {
    if (!scrollContainerRef.current) return;
    const { scrollLeft, scrollWidth, clientWidth } = scrollContainerRef.current;
    setShowLeftArrow(scrollLeft > 10);
    setShowRightArrow(scrollLeft < scrollWidth - clientWidth - 10);
  };

  const scroll = (direction: 'left' | 'right') => {
    if (!scrollContainerRef.current) return;
    const scrollAmount = 300;
    scrollContainerRef.current.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  React.useEffect(() => {
    const container = scrollContainerRef.current;
    if (container) {
      container.addEventListener('scroll', updateArrows);
      updateArrows();
    }
    return () => container?.removeEventListener('scroll', updateArrows);
  }, []);

  return (
    <Box position="relative">
      {/* Left scroll button */}
      {showLeftArrow && (
        <Button
          position="absolute"
          left="-4"
          top="50%"
          transform="translateY(-50%)"
          zIndex={2}
          size="sm"
          borderRadius="full"
          colorScheme="purple"
          onClick={() => scroll('left')}
          boxShadow="md"
          aria-label="Scroll left"
        >
          ←
        </Button>
      )}

      {/* Right scroll button */}
      {showRightArrow && (
        <Button
          position="absolute"
          right="-4"
          top="50%"
          transform="translateY(-50%)"
          zIndex={2}
          size="sm"
          borderRadius="full"
          colorScheme="purple"
          onClick={() => scroll('right')}
          boxShadow="md"
          aria-label="Scroll right"
        >
          →
        </Button>
      )}

      <Box
        ref={scrollContainerRef}
        overflowX="auto"
        overflowY="hidden"
        pb={4}
        mx={4}
        css={{
          scrollSnapType: 'x mandatory',
          scrollPadding: '0 16px',
          WebkitOverflowScrolling: 'touch',
          '&::-webkit-scrollbar': {
            height: '8px',
          },
          '&::-webkit-scrollbar-track': {
            backgroundColor: 'rgba(0,0,0,0.05)',
            borderRadius: '8px',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(128,90,213,0.4)',
            borderRadius: '8px',
            '&:hover': {
              backgroundColor: 'rgba(128,90,213,0.6)',
            },
          },
        }}
      >
        <HStack spacing={4} w="max-content" pr={4}>
          {lessons.map((lesson) => (
            <Box key={lesson.title} flexShrink={0} css={{ scrollSnapAlign: 'start' }}>
              <EducationalCard {...lesson} />
            </Box>
          ))}
        </HStack>
      </Box>
    </Box>
  );
};

/**
 * Main Libber Dashboard component
 */
export const LibberDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data: stats, isLoading } = useLibberStats();
  const { data: libberStoriesData, isLoading: isStoriesLoading } = useLibberStories();
  const navigate = useNavigate();

  // Get the first active story for the timeline
  const activeStory = React.useMemo(() => {
    if (!libberStoriesData) return null;
    // libberStoriesData should have items array with stories
    const stories = (libberStoriesData as any)?.items || [];
    const active = stories.find((s: any) => s.isActive || s.canInteract);
    return active || stories[0] || null;
  }, [libberStoriesData]);

  // Build timeline story from active story
  const timelineStory: StoryForTimeline | null = activeStory ? {
    id: activeStory.id,
    title: activeStory.title || 'Story',
    totalParts: 1,
    currentPart: 1,
    steps: generateLibberTimelineSteps(activeStory.status || 'madlibized'),
  } : null;

  const hasSession = stats?.hasAvailableSession;
  const hasContent = (stats?.recentVideos?.length || 0) > 0 || (stats?.recentStorybooks?.length || 0) > 0;

  return (
    <Box minH="100vh" bg="gray.50">
      {/* Story Timeline (simplified for Libber) */}
      <StoryTimeline
        story={timelineStory}
        userRole="libber"
        onNodeClick={(step) => console.log('Clicked step:', step)}
        isLoading={isLoading || isStoriesLoading}
      />

      <Container maxW="container.lg" py={6}>
        <VStack spacing={8} align="stretch">
          {/* Welcome Header */}
          <HStack spacing={4}>
            <Avatar
              size="xl"
              name={user?.displayName}
              src={user?.avatarUrl}
              bg="purple.400"
            />
            <VStack align="start" spacing={1}>
              <Heading size="lg">
                Hi, {user?.displayName || 'Friend'}!
              </Heading>
              <Text fontSize="lg" color="gray.600">
                Ready to learn and play?
              </Text>
            </VStack>
          </HStack>

          {/* Primary Action Area */}
          {isLoading ? (
            <Skeleton height="80px" borderRadius="xl" />
          ) : hasSession ? (
            <BigActionButton
              icon={FiPlay}
              label="Start Learning!"
              sublabel={`${stats?.nextSession?.blanksRemaining} words to fill`}
              to="/libber/learning-session"
              colorScheme="purple"
            />
          ) : (
            <VStack spacing={4} align="stretch">
              <Heading size="md" color="gray.600">
                Learn Word Types
              </Heading>
              <EducationalCarousel />
            </VStack>
          )}

          {/* My Videos Section */}
          {(stats?.recentVideos?.length || 0) > 0 && (
            <Box>
              <Flex justify="space-between" align="center" mb={4}>
                <Heading size="md">My Videos</Heading>
                <Button
                  as={Link}
                  to="/libber/my-videos"
                  size="sm"
                  variant="ghost"
                  colorScheme="purple"
                >
                  See All
                </Button>
              </Flex>
              <HStack
                spacing={4}
                overflowX="auto"
                pb={2}
                css={{
                  '&::-webkit-scrollbar': { height: '4px' },
                  '&::-webkit-scrollbar-thumb': {
                    backgroundColor: 'rgba(0,0,0,0.2)',
                    borderRadius: '4px',
                  },
                }}
              >
                {stats?.recentVideos?.map((video) => (
                  <VideoCard key={video.id} video={video} />
                ))}
              </HStack>
            </Box>
          )}

          {/* My Storybooks Section */}
          {(stats?.recentStorybooks?.length || 0) > 0 && (
            <Box>
              <Flex justify="space-between" align="center" mb={4}>
                <Heading size="md">My Storybooks</Heading>
                <Button
                  as={Link}
                  to="/libber/my-storybooks"
                  size="sm"
                  variant="ghost"
                  colorScheme="orange"
                >
                  See All
                </Button>
              </Flex>
              <SimpleGrid columns={{ base: 2, md: 4 }} spacing={4}>
                {stats?.recentStorybooks?.slice(0, 4).map((storybook) => (
                  <StorybookCard key={storybook.id} storybook={storybook} />
                ))}
              </SimpleGrid>
            </Box>
          )}

          {/* Messages from Uncle Mat */}
          {(stats?.unreadFeedbackCount || 0) > 0 && (
            <Card
              bg="orange.50"
              borderColor="orange.200"
              borderWidth="2px"
              cursor="pointer"
              onClick={() => navigate('/libber/feedback')}
              _hover={{ shadow: 'md' }}
            >
              <CardBody>
                <HStack justify="space-between">
                  <HStack spacing={4}>
                    <Circle size="50px" bg="orange.100">
                      <Icon as={FiMessageCircle} boxSize={6} color="orange.500" />
                    </Circle>
                    <VStack align="start" spacing={0}>
                      <Heading size="sm">Messages from Uncle Mat</Heading>
                      <Text color="gray.600">
                        You have new messages!
                      </Text>
                    </VStack>
                  </HStack>
                  <Badge
                    colorScheme="orange"
                    fontSize="lg"
                    px={3}
                    py={1}
                    borderRadius="full"
                  >
                    {stats?.unreadFeedbackCount}
                  </Badge>
                </HStack>
              </CardBody>
            </Card>
          )}

          {/* Achievements */}
          <Box>
            <Heading size="md" mb={4}>
              My Achievements
            </Heading>
            <Card>
              <CardBody>
                <HStack justify="space-around" py={2}>
                  <AchievementBadge
                    icon={FiPlay}
                    label="Sessions"
                    value={stats?.achievements?.sessions || 0}
                    color="purple"
                  />
                  <AchievementBadge
                    icon={FiBook}
                    label="Words"
                    value={stats?.achievements?.words || 0}
                    color="blue"
                  />
                  <AchievementBadge
                    icon={FiZap}
                    label="Day Streak"
                    value={stats?.achievements?.streak || 0}
                    color="orange"
                  />
                </HStack>
              </CardBody>
            </Card>
          </Box>

          {/* Quick Navigation for empty state */}
          {!hasContent && !hasSession && (
            <SimpleGrid columns={2} spacing={4}>
              <BigActionButton
                icon={FiVideo}
                label="My Videos"
                to="/libber/my-videos"
                colorScheme="blue"
              />
              <BigActionButton
                icon={FiBook}
                label="My Books"
                to="/libber/my-storybooks"
                colorScheme="orange"
              />
            </SimpleGrid>
          )}
        </VStack>
      </Container>
    </Box>
  );
};

export default LibberDashboard;
