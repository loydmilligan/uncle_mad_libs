/**
 * SessionFeedback Component
 * Displays performance feedback and encouragement after session completion
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Heading,
  Icon,
  Progress,
  Badge,
  Divider,
  useColorModeValue,
} from '@chakra-ui/react';
import {
  FiAward,
  FiTrendingUp,
  FiStar,
  FiTarget,
  FiCheckCircle,
} from 'react-icons/fi';
import {
  getPerformanceScoreColor,
  getPerformanceScoreLabel,
} from '../../../../shared/types';

export interface SessionFeedbackProps {
  /** Performance score (0-100) */
  performanceScore: number;
  /** Feedback message */
  feedbackMessage: string;
  /** Number of activities completed */
  activitiesCompleted?: number;
  /** Total activities */
  totalActivities?: number;
  /** Number of words submitted */
  wordsSubmitted?: number;
  /** Session number */
  sessionNumber?: number;
  /** Show detailed breakdown */
  showDetails?: boolean;
}

/**
 * Feedback component shown after session completion
 */
export const SessionFeedback: React.FC<SessionFeedbackProps> = ({
  performanceScore,
  feedbackMessage,
  activitiesCompleted,
  totalActivities,
  wordsSubmitted = 3,
  sessionNumber,
  showDetails = true,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const scoreColor = getPerformanceScoreColor(performanceScore);
  const scoreLabel = getPerformanceScoreLabel(performanceScore);

  /**
   * Get achievement icon based on score
   */
  const getAchievementIcon = () => {
    if (performanceScore >= 90) return FiAward;
    if (performanceScore >= 75) return FiStar;
    if (performanceScore >= 60) return FiTrendingUp;
    return FiTarget;
  };

  /**
   * Get encouraging message based on score
   */
  const getEncouragingMessage = () => {
    if (performanceScore >= 90) {
      return 'You\'re a word wizard! 🌟';
    }
    if (performanceScore >= 75) {
      return 'Fantastic learning! Keep it up! 🎉';
    }
    if (performanceScore >= 60) {
      return 'Good work! You\'re getting better! 💪';
    }
    return 'Great effort! Practice makes perfect! 🚀';
  };

  const AchievementIcon = getAchievementIcon();

  return (
    <Box
      p={8}
      bg={bgColor}
      borderRadius="xl"
      border="2px solid"
      borderColor={`${scoreColor}.300`}
      boxShadow="xl"
      maxW="600px"
      mx="auto"
    >
      <VStack spacing={6} align="stretch">
        {/* Main Achievement */}
        <VStack spacing={3}>
          <Icon
            as={AchievementIcon}
            boxSize={16}
            color={`${scoreColor}.500`}
          />

          <Heading size="xl" textAlign="center" color={`${scoreColor}.600`}>
            {scoreLabel}!
          </Heading>

          {sessionNumber && (
            <Badge colorScheme="blue" fontSize="md" px={3} py={1}>
              Session #{sessionNumber} Complete
            </Badge>
          )}

          <Text fontSize="lg" textAlign="center" color="gray.600">
            {getEncouragingMessage()}
          </Text>
        </VStack>

        <Divider />

        {/* Performance Score */}
        <Box textAlign="center">
          <Text fontSize="sm" fontWeight="semibold" color="gray.600" mb={2}>
            YOUR PERFORMANCE SCORE
          </Text>
          <HStack justify="center" spacing={4}>
            <Text fontSize="6xl" fontWeight="bold" color={`${scoreColor}.600`}>
              {performanceScore}
            </Text>
            <VStack align="start" spacing={0}>
              <Text fontSize="2xl" color="gray.500">
                / 100
              </Text>
              <Progress
                value={performanceScore}
                colorScheme={scoreColor}
                size="sm"
                w="100px"
                borderRadius="full"
              />
            </VStack>
          </HStack>
        </Box>

        {/* Feedback Message */}
        <Box
          p={4}
          bg={`${scoreColor}.50`}
          borderRadius="md"
          border="1px solid"
          borderColor={`${scoreColor}.200`}
        >
          <Text fontSize="md" textAlign="center" color={`${scoreColor}.800`}>
            {feedbackMessage}
          </Text>
        </Box>

        {/* Detailed Breakdown */}
        {showDetails && (
          <VStack spacing={3} pt={4}>
            <Text fontSize="sm" fontWeight="semibold" color="gray.600">
              SESSION BREAKDOWN
            </Text>

            {/* Activities */}
            {activitiesCompleted !== undefined && totalActivities !== undefined && (
              <HStack
                justify="space-between"
                w="full"
                p={3}
                bg={useColorModeValue('blue.50', 'blue.900')}
                borderRadius="md"
              >
                <HStack spacing={2}>
                  <Icon as={FiCheckCircle} color="blue.500" />
                  <Text fontSize="sm" fontWeight="medium">
                    Activities Completed
                  </Text>
                </HStack>
                <Badge colorScheme="blue" fontSize="md">
                  {activitiesCompleted} / {totalActivities}
                </Badge>
              </HStack>
            )}

            {/* Words Submitted */}
            <HStack
              justify="space-between"
              w="full"
              p={3}
              bg={useColorModeValue('green.50', 'green.900')}
              borderRadius="md"
            >
              <HStack spacing={2}>
                <Icon as={FiAward} color="green.500" />
                <Text fontSize="sm" fontWeight="medium">
                  Words Submitted
                </Text>
              </HStack>
              <Badge colorScheme="green" fontSize="md">
                {wordsSubmitted}
              </Badge>
            </HStack>
          </VStack>
        )}

        {/* Score Breakdown Legend */}
        <Box
          p={3}
          bg="gray.50"
          borderRadius="md"
          border="1px solid"
          borderColor={borderColor}
        >
          <Text fontSize="xs" color="gray.600" textAlign="center" lineHeight="tall">
            Your score is based on activity completion (40%), quiz performance (40%), and
            word submission quality (20%)
          </Text>
        </Box>
      </VStack>
    </Box>
  );
};

export default SessionFeedback;
