/**
 * Story Timeline Component
 *
 * Displays the progress of a story through its lifecycle stages.
 * Supports different views for Uncle Mat (full detail) vs Libber (simplified).
 */
import React from 'react';
import {
  Box,
  HStack,
  VStack,
  Text,
  Icon,
  IconButton,
  Heading,
  Select,
  Tooltip,
  useColorModeValue,
  Flex,
  Circle,
  Spinner,
} from '@chakra-ui/react';
import {
  FiChevronLeft,
  FiChevronRight,
  FiCheck,
  FiEdit3,
  FiSend,
  FiUsers,
  FiVideo,
  FiEye,
  FiMessageCircle,
  FiBook,
  FiStar,
  FiPlay,
} from 'react-icons/fi';
import { IconType } from 'react-icons';

// Timeline step definitions
export type TimelineStepType =
  | 'story_created'
  | 'madlibized'
  | 'blanks_sent'
  | 'filling_blanks'
  | 'content_generated'
  | 'content_viewed'
  | 'uncle_review'
  | 'storybook_assembly'
  | 'published';

export type TimelineStepStatus = 'complete' | 'in_progress' | 'future';

export interface TimelineStep {
  id: string;
  type: TimelineStepType;
  label: string;
  status: TimelineStepStatus;
  partNumber?: number;
  timestamp?: string;
  hasNotification?: boolean;
  notificationSeen?: boolean;
}

export interface StoryForTimeline {
  id: string;
  title: string;
  totalParts: number;
  currentPart: number;
  steps: TimelineStep[];
}

interface StoryTimelineProps {
  story: StoryForTimeline | null;
  userRole: 'uncle_mat' | 'libber';
  allStories?: StoryForTimeline[];
  onNodeClick?: (step: TimelineStep) => void;
  onPartChange?: (part: number) => void;
  onStoryChange?: (storyId: string) => void;
  isLoading?: boolean;
}

// Step icon mapping
const STEP_ICONS: Record<TimelineStepType, IconType> = {
  story_created: FiEdit3,
  madlibized: FiEdit3,
  blanks_sent: FiSend,
  filling_blanks: FiUsers,
  content_generated: FiVideo,
  content_viewed: FiEye,
  uncle_review: FiMessageCircle,
  storybook_assembly: FiBook,
  published: FiStar,
};

// Step labels for display
const STEP_LABELS: Record<TimelineStepType, string> = {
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

// Simplified labels for Libber view
const LIBBER_STEP_LABELS: Record<TimelineStepType, string> = {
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

/**
 * Individual timeline node
 */
const TimelineNode: React.FC<{
  step: TimelineStep;
  userRole: 'uncle_mat' | 'libber';
  isClickable: boolean;
  onClick?: () => void;
}> = ({ step, userRole, isClickable, onClick }) => {
  const completeColor = useColorModeValue('green.500', 'green.400');
  const inProgressColor = useColorModeValue('purple.500', 'purple.400');
  const futureColor = useColorModeValue('gray.300', 'gray.600');

  // Get colors based on status
  const bgColor =
    step.status === 'complete'
      ? completeColor
      : step.status === 'in_progress'
        ? inProgressColor
        : futureColor;

  const borderStyle = step.status === 'future' ? 'dashed' : 'solid';

  // Get label based on role
  const label =
    userRole === 'libber' ? LIBBER_STEP_LABELS[step.type] : step.label;

  // Collapse Uncle Mat sections for Libber
  const isCollapsed =
    userRole === 'libber' &&
    ['story_created', 'madlibized', 'uncle_review', 'storybook_assembly'].includes(
      step.type
    );

  return (
    <Tooltip
      label={`${label}${step.timestamp ? ` - ${new Date(step.timestamp).toLocaleDateString()}` : ''}`}
      placement="top"
      hasArrow
    >
      <VStack
        spacing={1}
        cursor={isClickable ? 'pointer' : 'default'}
        onClick={isClickable ? onClick : undefined}
        opacity={step.status === 'future' ? 0.5 : 1}
        transition="all 0.2s"
        _hover={isClickable ? { transform: 'scale(1.05)' } : undefined}
        minW={isCollapsed ? '40px' : '60px'}
      >
        {/* Node circle */}
        <Box position="relative">
          <Circle
            size={isCollapsed ? '32px' : '40px'}
            bg={bgColor}
            border={`2px ${borderStyle}`}
            borderColor={bgColor}
            color="white"
            animation={
              step.status === 'in_progress'
                ? 'pulse 2s ease-in-out infinite'
                : undefined
            }
            boxShadow={
              step.status === 'in_progress'
                ? `0 0 0 4px ${inProgressColor}40`
                : undefined
            }
          >
            {step.status === 'complete' ? (
              <Icon as={FiCheck} boxSize={isCollapsed ? 4 : 5} />
            ) : step.status === 'in_progress' ? (
              <Icon as={FiPlay} boxSize={isCollapsed ? 4 : 5} />
            ) : (
              <Icon as={STEP_ICONS[step.type]} boxSize={isCollapsed ? 4 : 5} />
            )}
          </Circle>

          {/* Notification badge */}
          {step.hasNotification && (
            <Circle
              size="12px"
              bg={step.notificationSeen ? 'gray.400' : 'red.500'}
              position="absolute"
              top="-2px"
              right="-2px"
              border="2px solid white"
            />
          )}
        </Box>

        {/* Label */}
        {!isCollapsed && (
          <Text
            fontSize="xs"
            fontWeight={step.status === 'in_progress' ? 'bold' : 'normal'}
            color={step.status === 'future' ? 'gray.400' : 'gray.700'}
            textAlign="center"
            maxW="70px"
            noOfLines={2}
          >
            {label}
          </Text>
        )}
      </VStack>
    </Tooltip>
  );
};

/**
 * Connector line between nodes
 */
const TimelineConnector: React.FC<{
  status: TimelineStepStatus;
}> = ({ status }) => {
  const completeColor = useColorModeValue('green.500', 'green.400');
  const inProgressColor = useColorModeValue('purple.500', 'purple.400');
  const futureColor = useColorModeValue('gray.300', 'gray.600');

  const color =
    status === 'complete'
      ? completeColor
      : status === 'in_progress'
        ? inProgressColor
        : futureColor;

  return (
    <Box
      flex="1"
      h="3px"
      minW="20px"
      maxW="60px"
      bg={color}
      borderRadius="full"
      opacity={status === 'future' ? 0.5 : 1}
      style={{
        borderStyle: status === 'future' ? 'dashed' : 'solid',
      }}
    />
  );
};

/**
 * Story Timeline main component
 */
export const StoryTimeline: React.FC<StoryTimelineProps> = ({
  story,
  userRole,
  allStories = [],
  onNodeClick,
  onPartChange,
  onStoryChange,
  isLoading = false,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.700');

  if (isLoading) {
    return (
      <Box
        bg={bgColor}
        borderBottom="1px"
        borderColor={borderColor}
        px={4}
        py={4}
      >
        <HStack justify="center">
          <Spinner size="sm" />
          <Text color="gray.500">Loading timeline...</Text>
        </HStack>
      </Box>
    );
  }

  if (!story) {
    return (
      <Box
        bg={bgColor}
        borderBottom="1px"
        borderColor={borderColor}
        px={4}
        py={4}
      >
        <Text color="gray.500" textAlign="center">
          No active story. {userRole === 'uncle_mat' ? 'Create a story to get started!' : 'Check back soon!'}
        </Text>
      </Box>
    );
  }

  // Filter steps for Libber view (collapse Uncle Mat sections)
  const visibleSteps =
    userRole === 'libber'
      ? story.steps.filter(
          (step) =>
            !['story_created', 'madlibized'].includes(step.type) ||
            step.status !== 'complete'
        )
      : story.steps;

  return (
    <Box
      bg={bgColor}
      borderBottom="1px"
      borderColor={borderColor}
      px={4}
      py={4}
    >
      {/* Header row */}
      <Flex
        justify="space-between"
        align="center"
        mb={4}
        flexWrap="wrap"
        gap={2}
      >
        {/* Story title and selector */}
        <HStack spacing={3}>
          <Heading size="sm" noOfLines={1} maxW="200px">
            {story.title}
          </Heading>

          {allStories.length > 1 && (
            <Select
              size="sm"
              w="auto"
              value={story.id}
              onChange={(e) => onStoryChange?.(e.target.value)}
            >
              {allStories.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title}
                </option>
              ))}
            </Select>
          )}
        </HStack>

        {/* Part navigator */}
        {story.totalParts > 1 && (
          <HStack spacing={1}>
            <IconButton
              aria-label="Previous part"
              icon={<FiChevronLeft />}
              size="sm"
              variant="ghost"
              isDisabled={story.currentPart <= 1}
              onClick={() => onPartChange?.(story.currentPart - 1)}
            />
            <Text fontSize="sm" fontWeight="medium" minW="80px" textAlign="center">
              Part {story.currentPart} of {story.totalParts}
            </Text>
            <IconButton
              aria-label="Next part"
              icon={<FiChevronRight />}
              size="sm"
              variant="ghost"
              isDisabled={story.currentPart >= story.totalParts}
              onClick={() => onPartChange?.(story.currentPart + 1)}
            />
          </HStack>
        )}
      </Flex>

      {/* Timeline bar */}
      <HStack
        spacing={0}
        align="flex-start"
        justify="center"
        overflowX="auto"
        py={2}
        px={2}
        css={{
          '&::-webkit-scrollbar': {
            height: '4px',
          },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: 'rgba(0,0,0,0.2)',
            borderRadius: '4px',
          },
        }}
      >
        {visibleSteps.map((step, index) => (
          <React.Fragment key={step.id}>
            <TimelineNode
              step={step}
              userRole={userRole}
              isClickable={step.status !== 'future'}
              onClick={() => onNodeClick?.(step)}
            />
            {index < visibleSteps.length - 1 && (
              <TimelineConnector
                status={
                  visibleSteps[index + 1].status === 'complete'
                    ? 'complete'
                    : step.status === 'complete'
                      ? 'in_progress'
                      : 'future'
                }
              />
            )}
          </React.Fragment>
        ))}
      </HStack>

      {/* Add pulse animation keyframes */}
      <style>
        {`
          @keyframes pulse {
            0%, 100% {
              box-shadow: 0 0 0 0 rgba(128, 90, 213, 0.4);
            }
            50% {
              box-shadow: 0 0 0 8px rgba(128, 90, 213, 0);
            }
          }
        `}
      </style>
    </Box>
  );
};

/**
 * Helper function to generate demo timeline steps for testing
 */
export function generateDemoSteps(
  currentStep: TimelineStepType = 'filling_blanks'
): TimelineStep[] {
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

  const currentIndex = allSteps.indexOf(currentStep);

  return allSteps.map((type, index) => ({
    id: `step-${index}`,
    type,
    label: STEP_LABELS[type],
    status:
      index < currentIndex
        ? 'complete'
        : index === currentIndex
          ? 'in_progress'
          : 'future',
    timestamp:
      index <= currentIndex
        ? new Date(Date.now() - (currentIndex - index) * 86400000).toISOString()
        : undefined,
    hasNotification: index === currentIndex && type === 'filling_blanks',
    notificationSeen: false,
  }));
}

export default StoryTimeline;
