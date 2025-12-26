/**
 * LibberPerformance Component
 * Analytics component showing Libber progress over time
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Heading,
  Progress,
  Badge,
  Stat,
  StatLabel,
  StatNumber,
  StatHelpText,
  StatGroup,
  Icon,
  useColorModeValue,
  SimpleGrid,
} from '@chakra-ui/react';
import {
  FiActivity,
  FiCheckCircle,
  FiClock,
  FiTrendingUp,
  FiTarget,
} from 'react-icons/fi';

export interface ActivityPerformance {
  id: string;
  sessionId: string;
  activityType: string;
  blankType: string;
  completionStatus: string;
  performanceData: {
    correctAnswers?: number;
    totalQuestions?: number;
    timeSeconds?: number;
    skipped?: boolean;
  };
  startedAt: string;
  completedAt?: string;
}

export interface LibberPerformanceProps {
  /** List of activities for analysis */
  activities: ActivityPerformance[];
  /** Show detailed breakdown */
  showDetails?: boolean;
}

/**
 * Performance analytics component for Libber progress tracking
 */
export const LibberPerformance: React.FC<LibberPerformanceProps> = ({
  activities,
  showDetails = true,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  // Calculate metrics
  const totalActivities = activities.length;
  const completedActivities = activities.filter(
    (a) => a.completionStatus === 'completed'
  ).length;

  const completionRate =
    totalActivities > 0 ? (completedActivities / totalActivities) * 100 : 0;

  // Quiz performance
  let totalQuestions = 0;
  let totalCorrect = 0;
  let totalTime = 0;

  activities.forEach((activity) => {
    if (activity.performanceData) {
      totalQuestions += activity.performanceData.totalQuestions || 0;
      totalCorrect += activity.performanceData.correctAnswers || 0;
      totalTime += activity.performanceData.timeSeconds || 0;
    }
  });

  const accuracy = totalQuestions > 0 ? (totalCorrect / totalQuestions) * 100 : 0;
  const avgTimePerActivity =
    completedActivities > 0 ? totalTime / completedActivities : 0;

  // Activity type breakdown
  const activityTypes: Record<string, number> = {};
  activities.forEach((activity) => {
    activityTypes[activity.activityType] =
      (activityTypes[activity.activityType] || 0) + 1;
  });

  // Get performance level
  const getPerformanceLevel = () => {
    if (accuracy >= 90) return { level: 'Excellent', color: 'green' };
    if (accuracy >= 75) return { level: 'Good', color: 'blue' };
    if (accuracy >= 60) return { level: 'Fair', color: 'yellow' };
    return { level: 'Needs Practice', color: 'orange' };
  };

  const performanceLevel = getPerformanceLevel();

  if (totalActivities === 0) {
    return (
      <Box
        p={8}
        bg={bgColor}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
        textAlign="center"
      >
        <Icon as={FiActivity} boxSize={12} color="gray.400" mb={4} />
        <Text fontSize="lg" color="gray.600">
          No activity data available yet
        </Text>
        <Text fontSize="sm" color="gray.500" mt={2}>
          Complete some learning sessions to see your progress!
        </Text>
      </Box>
    );
  }

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      boxShadow="md"
    >
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={3}>
            <Icon as={FiTrendingUp} boxSize={6} color="brand.500" />
            <Heading size="lg">Performance Analytics</Heading>
          </HStack>

          <Badge colorScheme={performanceLevel.color} fontSize="md" px={3} py={1}>
            {performanceLevel.level}
          </Badge>
        </HStack>

        {/* Key Metrics */}
        <StatGroup>
          <Stat>
            <StatLabel>
              <HStack spacing={2}>
                <Icon as={FiCheckCircle} color="green.500" />
                <Text>Completion Rate</Text>
              </HStack>
            </StatLabel>
            <StatNumber>{Math.round(completionRate)}%</StatNumber>
            <StatHelpText>
              {completedActivities} of {totalActivities} activities
            </StatHelpText>
          </Stat>

          <Stat>
            <StatLabel>
              <HStack spacing={2}>
                <Icon as={FiTarget} color="blue.500" />
                <Text>Quiz Accuracy</Text>
              </HStack>
            </StatLabel>
            <StatNumber>{Math.round(accuracy)}%</StatNumber>
            <StatHelpText>
              {totalCorrect} of {totalQuestions} correct
            </StatHelpText>
          </Stat>

          <Stat>
            <StatLabel>
              <HStack spacing={2}>
                <Icon as={FiClock} color="purple.500" />
                <Text>Avg Time</Text>
              </HStack>
            </StatLabel>
            <StatNumber>{Math.round(avgTimePerActivity)}s</StatNumber>
            <StatHelpText>per activity</StatHelpText>
          </Stat>
        </StatGroup>

        {/* Progress Bars */}
        {showDetails && (
          <VStack spacing={4} align="stretch">
            <Box>
              <HStack justify="space-between" mb={2}>
                <Text fontSize="sm" fontWeight="semibold">
                  Completion Progress
                </Text>
                <Text fontSize="sm" color="gray.600">
                  {Math.round(completionRate)}%
                </Text>
              </HStack>
              <Progress
                value={completionRate}
                colorScheme="green"
                size="md"
                borderRadius="full"
              />
            </Box>

            <Box>
              <HStack justify="space-between" mb={2}>
                <Text fontSize="sm" fontWeight="semibold">
                  Quiz Accuracy
                </Text>
                <Text fontSize="sm" color="gray.600">
                  {Math.round(accuracy)}%
                </Text>
              </HStack>
              <Progress
                value={accuracy}
                colorScheme="blue"
                size="md"
                borderRadius="full"
              />
            </Box>
          </VStack>
        )}

        {/* Activity Breakdown */}
        {showDetails && Object.keys(activityTypes).length > 0 && (
          <Box>
            <Text fontSize="sm" fontWeight="semibold" mb={3}>
              Activity Types
            </Text>
            <SimpleGrid columns={2} spacing={3}>
              {Object.entries(activityTypes).map(([type, count]) => (
                <Box
                  key={type}
                  p={3}
                  bg={useColorModeValue('gray.50', 'gray.700')}
                  borderRadius="md"
                >
                  <HStack justify="space-between">
                    <Text fontSize="sm" textTransform="capitalize">
                      {type.replace('_', ' ')}
                    </Text>
                    <Badge colorScheme="purple">{count}</Badge>
                  </HStack>
                </Box>
              ))}
            </SimpleGrid>
          </Box>
        )}

        {/* Recent Activity Trend */}
        {showDetails && activities.length > 0 && (
          <Box
            p={4}
            bg={useColorModeValue('blue.50', 'blue.900')}
            borderRadius="md"
          >
            <Text fontSize="sm" fontWeight="semibold" mb={2}>
              Recent Performance
            </Text>
            <Text fontSize="xs" color="gray.600">
              Last activity:{' '}
              {new Date(activities[0].startedAt).toLocaleDateString()}
            </Text>
            <Text fontSize="xs" color="gray.600">
              Total activities completed: {completedActivities}
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default LibberPerformance;
