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
import { useLibberStats, Video, Storybook } from '../../services/dashboardService';
import { StoryTimeline, generateDemoSteps, StoryForTimeline } from '../../components/story/StoryTimeline';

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

  return (
    <HStack
      spacing={4}
      overflowX="auto"
      pb={4}
      px={1}
      css={{
        '&::-webkit-scrollbar': { height: '6px' },
        '&::-webkit-scrollbar-thumb': {
          backgroundColor: 'rgba(0,0,0,0.2)',
          borderRadius: '6px',
        },
      }}
    >
      {lessons.map((lesson) => (
        <EducationalCard key={lesson.title} {...lesson} />
      ))}
    </HStack>
  );
};

/**
 * Main Libber Dashboard component
 */
export const LibberDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data: stats, isLoading } = useLibberStats();
  const navigate = useNavigate();

  // Demo timeline data (simplified for Libber)
  const demoStory: StoryForTimeline = {
    id: 'demo-1',
    title: "The Dragon's Birthday",
    totalParts: 1,
    currentPart: 1,
    steps: generateDemoSteps('filling_blanks'),
  };

  const hasSession = stats?.hasAvailableSession;
  const hasContent = (stats?.recentVideos?.length || 0) > 0 || (stats?.recentStorybooks?.length || 0) > 0;

  return (
    <Box minH="100vh" bg="gray.50">
      {/* Story Timeline (simplified for Libber) */}
      <StoryTimeline
        story={hasSession ? demoStory : null}
        userRole="libber"
        onNodeClick={(step) => console.log('Clicked step:', step)}
        isLoading={isLoading}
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
