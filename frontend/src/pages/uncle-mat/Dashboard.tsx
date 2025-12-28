/**
 * Uncle Mat Dashboard (T266)
 *
 * Adult user hub for story management, Libber coordination, and workflow access.
 * Features adaptive content based on user's story history.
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
  Badge,
  Flex,
  Avatar,
  AvatarGroup,
  Skeleton,
  SkeletonText,
  useColorModeValue,
  Divider,
  Progress,
} from '@chakra-ui/react';
import {
  FiPlus,
  FiFileText,
  FiSend,
  FiMessageCircle,
  FiUsers,
  FiEdit3,
  FiClock,
  FiCheckCircle,
  FiAlertCircle,
} from 'react-icons/fi';
import { useAuthStore } from '../../store/authStore';
import { useUncleMatStats, LibberProgress } from '../../services/dashboardService';
import { StoryTimeline, StoryForTimeline, TimelineStep, TimelineStepType, TimelineStepStatus } from '../../components/story/StoryTimeline';
import { useMostRecentMadLib } from '../../services/madlibService';

/**
 * Generate timeline steps based on mad lib status
 */
function generateTimelineSteps(madlibStatus: string): TimelineStep[] {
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
    story_created: 'Story Created',
    madlibized: 'Madlibized',
    blanks_sent: 'Sent to Libbers',
    filling_blanks: 'Filling Blanks',
    content_generated: 'Content Ready',
    content_viewed: 'Watched',
    uncle_review: 'Reviewed',
    storybook_assembly: 'Assembling',
    published: 'Published',
  };

  // Map madlib status to timeline step
  const statusToStep: Record<string, TimelineStepType> = {
    'draft': 'madlibized',
    'submitted': 'blanks_sent',
    'active': 'blanks_sent',
    'in_progress': 'filling_blanks',
    'completed': 'content_generated',
  };

  const currentStep = statusToStep[madlibStatus] || 'madlibized';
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
 * Quick action button component
 */
const QuickActionButton: React.FC<{
  icon: React.ElementType;
  label: string;
  to: string;
  colorScheme?: string;
  badge?: number;
  isPrimary?: boolean;
}> = ({ icon, label, to, colorScheme = 'brand', badge, isPrimary = false }) => {
  const pulseAnimation = badge && badge > 0 ? 'pulse 2s infinite' : undefined;

  return (
    <Box position="relative" overflow="visible">
      <Button
        as={Link}
        to={to}
        leftIcon={<Icon as={icon} boxSize={5} />}
        colorScheme={colorScheme}
        variant={isPrimary ? 'solid' : 'outline'}
        size="lg"
        h="60px"
        px={6}
        animation={pulseAnimation}
        _hover={{ transform: 'translateY(-2px)', shadow: 'md' }}
        transition="all 0.2s"
      >
        {label}
      </Button>
      {badge !== undefined && badge > 0 && (
        <Badge
          colorScheme="red"
          position="absolute"
          top="-4px"
          right="-4px"
          borderRadius="full"
          px={2}
          py={0.5}
          fontSize="xs"
          fontWeight="bold"
          zIndex={1}
        >
          {badge > 99 ? '99+' : badge}
        </Badge>
      )}
    </Box>
  );
};

/**
 * Stat card for the Active Work Grid
 */
const StatCard: React.FC<{
  title: string;
  count: number;
  icon: React.ElementType;
  colorScheme: string;
  description: string;
  to: string;
  hasAction?: boolean;
}> = ({ title, count, icon, colorScheme, description, to, hasAction = false }) => {
  const navigate = useNavigate();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue(`${colorScheme}.200`, `${colorScheme}.700`);

  return (
    <Card
      bg={bgColor}
      borderWidth="2px"
      borderColor={borderColor}
      cursor="pointer"
      onClick={() => navigate(to)}
      _hover={{ transform: 'translateY(-4px)', shadow: 'lg' }}
      transition="all 0.2s"
      animation={hasAction && count > 0 ? 'pulse 2s infinite' : undefined}
    >
      <CardBody>
        <VStack spacing={3} align="stretch">
          <HStack justify="space-between">
            <Icon as={icon} boxSize={8} color={`${colorScheme}.500`} />
            <Heading size="2xl" color={`${colorScheme}.600`}>
              {count}
            </Heading>
          </HStack>
          <Heading size="sm" color="gray.700">
            {title}
          </Heading>
          <Text fontSize="sm" color="gray.500">
            {description}
          </Text>
        </VStack>
      </CardBody>
    </Card>
  );
};

/**
 * Libber progress row component
 */
const LibberProgressRow: React.FC<{ libber: LibberProgress }> = ({ libber }) => {
  return (
    <HStack
      spacing={4}
      p={3}
      borderRadius="md"
      _hover={{ bg: 'gray.50' }}
      transition="background 0.2s"
    >
      <Avatar size="sm" name={libber.displayName} src={libber.avatarUrl} />
      <VStack align="start" spacing={0} flex={1}>
        <Text fontWeight="medium" fontSize="sm">
          {libber.displayName}
        </Text>
        <HStack spacing={2} fontSize="xs" color="gray.500">
          <Text>{libber.sessionsCompleted} sessions</Text>
          <Text>|</Text>
          <Text>{libber.wordsSubmitted} words</Text>
        </HStack>
      </VStack>
      <VStack align="end" spacing={0}>
        <HStack spacing={1}>
          <Text fontSize="sm" fontWeight="bold" color="green.500">
            {libber.accuracy}%
          </Text>
          <Icon as={FiCheckCircle} color="green.500" boxSize={4} />
        </HStack>
        <Text fontSize="xs" color="gray.400">
          {new Date(libber.lastActive).toLocaleDateString()}
        </Text>
      </VStack>
    </HStack>
  );
};

/**
 * Empty state hero for new users
 */
const EmptyStateHero: React.FC = () => {
  const bgGradient = useColorModeValue(
    'linear(to-br, brand.50, purple.50)',
    'linear(to-br, brand.900, purple.900)'
  );

  return (
    <Box
      bgGradient={bgGradient}
      borderRadius="xl"
      p={8}
      textAlign="center"
    >
      <VStack spacing={6}>
        <Box
          w="120px"
          h="120px"
          bg="brand.100"
          borderRadius="full"
          display="flex"
          alignItems="center"
          justifyContent="center"
        >
          <Icon as={FiEdit3} boxSize={12} color="brand.500" />
        </Box>
        <Heading size="lg">Create Your First Story</Heading>
        <Text color="gray.600" maxW="md">
          Start by creating a story that your Libbers will help bring to life
          with their word choices. It's easy and fun!
        </Text>
        <Button
          as={Link}
          to="/uncle-mat/create-story"
          colorScheme="brand"
          size="lg"
          leftIcon={<FiPlus />}
          px={8}
        >
          Create Story
        </Button>
      </VStack>
    </Box>
  );
};

/**
 * Main Uncle Mat Dashboard component
 */
export const UncleMatDashboard: React.FC = () => {
  const { user } = useAuthStore();
  const { data: stats, isLoading, error } = useUncleMatStats();
  const { data: recentMadLib, isLoading: isMadLibLoading } = useMostRecentMadLib();

  // Build timeline story from most recent mad lib
  const timelineStory: StoryForTimeline | null = recentMadLib ? {
    id: recentMadLib.id,
    title: recentMadLib.storyTitle || 'Untitled Story',
    totalParts: 1,
    currentPart: 1,
    steps: generateTimelineSteps(recentMadLib.status),
  } : null;

  const hasStories = stats && stats.totalStories > 0;
  const hasPendingActions =
    stats && (stats.submissionsToReview > 0 || stats.awaitingSubmissions > 0);

  return (
    <Box minH="100vh" bg="gray.50">
      {/* Story Timeline */}
      <StoryTimeline
        story={hasStories ? timelineStory : null}
        userRole="uncle_mat"
        onNodeClick={(step) => console.log('Clicked step:', step)}
        onPartChange={(part) => console.log('Changed to part:', part)}
        isLoading={isLoading || isMadLibLoading}
      />

      <Container maxW="container.xl" py={6}>
        <VStack spacing={8} align="stretch">
          {/* Welcome Header */}
          <Flex justify="space-between" align="center" flexWrap="wrap" gap={4}>
            <VStack align="start" spacing={1}>
              <Heading size="lg">
                Welcome back, {user?.displayName || 'Uncle Mat'}!
              </Heading>
              {hasPendingActions && (
                <HStack color="orange.500">
                  <Icon as={FiAlertCircle} />
                  <Text fontSize="sm" fontWeight="medium">
                    You have items waiting for your attention
                  </Text>
                </HStack>
              )}
            </VStack>
          </Flex>

          {/* Conditional Content: Empty State or Dashboard */}
          {isLoading ? (
            <VStack spacing={6} align="stretch">
              <Skeleton height="200px" borderRadius="xl" />
              <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
                <Skeleton height="150px" borderRadius="lg" />
                <Skeleton height="150px" borderRadius="lg" />
                <Skeleton height="150px" borderRadius="lg" />
              </SimpleGrid>
            </VStack>
          ) : !hasStories ? (
            <EmptyStateHero />
          ) : (
            <>
              {/* Quick Actions Bar */}
              <Box>
                <Heading size="sm" mb={4} color="gray.600">
                  Quick Actions
                </Heading>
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
                  <QuickActionButton
                    icon={FiPlus}
                    label="Create Story"
                    to="/uncle-mat/create-story"
                    isPrimary
                  />
                  <QuickActionButton
                    icon={FiFileText}
                    label="My Stories"
                    to="/uncle-mat/draft-stories"
                    badge={stats?.drafts}
                  />
                  <QuickActionButton
                    icon={FiMessageCircle}
                    label="Review Submissions"
                    to="/uncle-mat/review-submissions"
                    colorScheme="orange"
                    badge={stats?.submissionsToReview}
                  />
                  <QuickActionButton
                    icon={FiUsers}
                    label="Groups"
                    to="/groups"
                    colorScheme="green"
                  />
                </HStack>
              </Box>

              {/* Active Work Grid */}
              <Box>
                <Heading size="sm" mb={4} color="gray.600">
                  Active Work
                </Heading>
                <SimpleGrid columns={{ base: 1, md: 3 }} spacing={6}>
                  <StatCard
                    title="My Stories"
                    count={stats?.drafts || 0}
                    icon={FiFileText}
                    colorScheme="orange"
                    description="Stories in progress"
                    to="/uncle-mat/draft-stories"
                  />
                  <StatCard
                    title="Awaiting Submissions"
                    count={stats?.awaitingSubmissions || 0}
                    icon={FiSend}
                    colorScheme="blue"
                    description="Madlibs sent to Libbers"
                    to="/uncle-mat/review-submissions"
                  />
                  <StatCard
                    title="Ready for Review"
                    count={stats?.submissionsToReview || 0}
                    icon={FiMessageCircle}
                    colorScheme="green"
                    description="Word submissions to approve"
                    to="/uncle-mat/review-submissions"
                    hasAction
                  />
                </SimpleGrid>
              </Box>

              {/* Two-Column Section */}
              <SimpleGrid columns={{ base: 1, lg: 2 }} spacing={6}>
                {/* Group Overview */}
                <Card>
                  <CardBody>
                    <VStack align="stretch" spacing={4}>
                      <Flex justify="space-between" align="center">
                        <Heading size="md">My Groups</Heading>
                        <Button
                          as={Link}
                          to="/groups"
                          size="sm"
                          variant="ghost"
                          colorScheme="brand"
                        >
                          View All
                        </Button>
                      </Flex>
                      <Divider />
                      <HStack spacing={4}>
                        <AvatarGroup size="md" max={5}>
                          <Avatar name="Family Fun" />
                          <Avatar name="School Group" />
                        </AvatarGroup>
                        <VStack align="start" spacing={0}>
                          <Text fontWeight="medium">2 Groups</Text>
                          <Text fontSize="sm" color="gray.500">
                            {stats?.activeLibbers || 0} active Libbers
                          </Text>
                        </VStack>
                      </HStack>
                    </VStack>
                  </CardBody>
                </Card>

                {/* Libber Progress */}
                <Card>
                  <CardBody>
                    <VStack align="stretch" spacing={4}>
                      <Heading size="md">Libber Progress</Heading>
                      <Divider />
                      {stats?.libberProgress && stats.libberProgress.length > 0 ? (
                        stats.libberProgress.slice(0, 3).map((libber) => (
                          <LibberProgressRow key={libber.userId} libber={libber} />
                        ))
                      ) : (
                        <Text color="gray.500" textAlign="center" py={4}>
                          No Libber activity yet. Invite Libbers to your groups!
                        </Text>
                      )}
                    </VStack>
                  </CardBody>
                </Card>
              </SimpleGrid>
            </>
          )}
        </VStack>
      </Container>

      {/* Pulse animation styles */}
      <style>
        {`
          @keyframes pulse {
            0%, 100% {
              box-shadow: 0 0 0 0 rgba(237, 137, 54, 0.4);
            }
            50% {
              box-shadow: 0 0 0 8px rgba(237, 137, 54, 0);
            }
          }
        `}
      </style>
    </Box>
  );
};

export default UncleMatDashboard;
