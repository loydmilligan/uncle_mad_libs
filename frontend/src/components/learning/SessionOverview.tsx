/**
 * SessionOverview Component
 * Displays learning session progress and status
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Progress,
  Badge,
  Divider,
  Icon,
  useColorModeValue,
} from '@chakra-ui/react';
import { FiCheckCircle, FiClock, FiTarget, FiAward } from 'react-icons/fi';
import {
  SessionSummary,
  getSessionProgressPercentage,
  getPerformanceScoreColor,
  getPerformanceScoreLabel,
} from '../../../../shared/types';

export interface SessionOverviewProps {
  /** Session summary data */
  summary: SessionSummary;
  /** Show detailed progress */
  showDetails?: boolean;
}

/**
 * Session overview component showing progress and completion status
 */
export const SessionOverview: React.FC<SessionOverviewProps> = ({
  summary,
  showDetails = true,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const accentColor = useColorModeValue('brand.50', 'brand.900');

  const overallProgress = getSessionProgressPercentage(summary);
  const isComplete = summary.status === 'completed';
  const isInProgress = summary.status === 'in_progress';

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      boxShadow="sm"
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={3}>
            <Icon as={FiTarget} boxSize={6} color="brand.500" />
            <VStack align="start" spacing={0}>
              <Text fontSize="xl" fontWeight="bold">
                Session #{summary.sessionNumber}
              </Text>
              <Text fontSize="sm" color="gray.600">
                Learning Session Progress
              </Text>
            </VStack>
          </HStack>

          <Badge
            colorScheme={isComplete ? 'green' : isInProgress ? 'blue' : 'gray'}
            fontSize="md"
            px={3}
            py={1}
            borderRadius="full"
          >
            {summary.status.replace('_', ' ').toUpperCase()}
          </Badge>
        </HStack>

        <Divider />

        {/* Overall Progress */}
        <Box>
          <HStack justify="space-between" mb={2}>
            <Text fontSize="sm" fontWeight="medium">
              Overall Progress
            </Text>
            <Text fontSize="sm" color="gray.600">
              {overallProgress}%
            </Text>
          </HStack>
          <Progress
            value={overallProgress}
            colorScheme="brand"
            size="lg"
            borderRadius="full"
            hasStripe
            isAnimated={isInProgress}
          />
        </Box>

        {showDetails && (
          <>
            {/* Activities Progress */}
            <Box bg={accentColor} p={4} borderRadius="md">
              <HStack justify="space-between" mb={3}>
                <HStack spacing={2}>
                  <Icon as={FiClock} color="brand.600" />
                  <Text fontSize="md" fontWeight="semibold">
                    Learning Activities
                  </Text>
                </HStack>
                <Text fontSize="sm" fontWeight="bold" color="brand.600">
                  {summary.activities.completed} / {summary.activities.total}
                </Text>
              </HStack>

              <Progress
                value={summary.activities.progressPct}
                colorScheme="brand"
                size="sm"
                borderRadius="full"
              />

              <Text fontSize="xs" color="gray.600" mt={2}>
                Complete all activities to learn about the words
              </Text>
            </Box>

            {/* Submissions Progress */}
            <Box bg={accentColor} p={4} borderRadius="md">
              <HStack justify="space-between" mb={3}>
                <HStack spacing={2}>
                  <Icon as={FiCheckCircle} color="brand.600" />
                  <Text fontSize="md" fontWeight="semibold">
                    Word Submissions
                  </Text>
                </HStack>
                <Text fontSize="sm" fontWeight="bold" color="brand.600">
                  {summary.submissions.approved} / {summary.submissions.needed}
                </Text>
              </HStack>

              <Progress
                value={summary.submissions.progressPct}
                colorScheme="brand"
                size="sm"
                borderRadius="full"
              />

              <Text fontSize="xs" color="gray.600" mt={2}>
                {summary.submissions.submitted > summary.submissions.approved && (
                  <>
                    {summary.submissions.submitted - summary.submissions.approved} word
                    {summary.submissions.submitted - summary.submissions.approved > 1 ? 's' : ''}{' '}
                    awaiting review •{' '}
                  </>
                )}
                Submit {summary.submissions.needed} words to complete
              </Text>
            </Box>
          </>
        )}

        {/* Completion Status */}
        {summary.readyForCompletion ? (
          <Box
            p={4}
            bg="green.50"
            borderRadius="md"
            border="1px solid"
            borderColor="green.200"
          >
            <HStack spacing={3}>
              <Icon as={FiCheckCircle} color="green.500" boxSize={5} />
              <VStack align="start" spacing={0}>
                <Text fontSize="md" fontWeight="semibold" color="green.700">
                  Ready to Complete!
                </Text>
                <Text fontSize="sm" color="green.600">
                  {summary.completionReason}
                </Text>
              </VStack>
            </HStack>
          </Box>
        ) : (
          <Box p={4} bg="blue.50" borderRadius="md" border="1px solid" borderColor="blue.200">
            <HStack spacing={3}>
              <Icon as={FiClock} color="blue.500" boxSize={5} />
              <VStack align="start" spacing={0}>
                <Text fontSize="md" fontWeight="semibold" color="blue.700">
                  In Progress
                </Text>
                <Text fontSize="sm" color="blue.600">
                  {summary.completionReason}
                </Text>
              </VStack>
            </HStack>
          </Box>
        )}

        {/* Performance Score (if completed) */}
        {isComplete && summary.performanceScore !== undefined && (
          <Box
            p={4}
            bg={`${getPerformanceScoreColor(summary.performanceScore)}.50`}
            borderRadius="md"
            border="1px solid"
            borderColor={`${getPerformanceScoreColor(summary.performanceScore)}.200`}
          >
            <HStack justify="space-between">
              <HStack spacing={3}>
                <Icon
                  as={FiAward}
                  color={`${getPerformanceScoreColor(summary.performanceScore)}.500`}
                  boxSize={6}
                />
                <VStack align="start" spacing={0}>
                  <Text
                    fontSize="md"
                    fontWeight="semibold"
                    color={`${getPerformanceScoreColor(summary.performanceScore)}.700`}
                  >
                    Performance Score
                  </Text>
                  <Text
                    fontSize="sm"
                    color={`${getPerformanceScoreColor(summary.performanceScore)}.600`}
                  >
                    {getPerformanceScoreLabel(summary.performanceScore)}
                  </Text>
                </VStack>
              </HStack>

              <Text
                fontSize="3xl"
                fontWeight="bold"
                color={`${getPerformanceScoreColor(summary.performanceScore)}.600`}
              >
                {summary.performanceScore}
              </Text>
            </HStack>
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default SessionOverview;
