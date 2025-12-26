/**
 * Submission Comparison Component
 * Side-by-side comparison of multiple submissions
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  SimpleGrid,
  Badge,
  Button,
  Icon,
  useColorModeValue,
  Divider,
  Avatar,
} from '@chakra-ui/react';
import { FiUsers, FiZap } from 'react-icons/fi';
import { SubmissionDetail } from '../../../../shared/types';

export interface SubmissionComparisonProps {
  submissions: SubmissionDetail[];
  onCombine?: (submissionIds: string[]) => void;
  onSelectSubmission?: (submissionId: string) => void;
  maxSubmissions?: number;
}

/**
 * Compare multiple submissions side-by-side
 */
export const SubmissionComparison: React.FC<SubmissionComparisonProps> = ({
  submissions,
  onCombine,
  onSelectSubmission,
  maxSubmissions = 4,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const headerBg = useColorModeValue('gray.50', 'gray.700');

  const displaySubmissions = submissions.slice(0, maxSubmissions);
  const canCombine = submissions.length >= 2 && submissions.length <= 4;

  return (
    <Box
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      p={6}
    >
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={3}>
            <Icon as={FiUsers} boxSize={6} color="brand.500" />
            <VStack align="start" spacing={0}>
              <Text fontSize="xl" fontWeight="bold">
                Compare Submissions
              </Text>
              <Text fontSize="sm" color="gray.600">
                {submissions.length} submission{submissions.length !== 1 ? 's' : ''} selected
              </Text>
            </VStack>
          </HStack>

          {canCombine && onCombine && (
            <Button
              leftIcon={<FiZap />}
              colorScheme="brand"
              onClick={() =>
                onCombine(submissions.map((s) => s.id))
              }
            >
              Combine Words
            </Button>
          )}
        </HStack>

        <Divider />

        {/* Comparison Grid */}
        <SimpleGrid columns={{ base: 1, md: 2, lg: displaySubmissions.length }} spacing={4}>
          {displaySubmissions.map((submission) => (
            <Box
              key={submission.id}
              p={4}
              bg={headerBg}
              borderRadius="md"
              cursor={onSelectSubmission ? 'pointer' : 'default'}
              onClick={() => onSelectSubmission?.(submission.id)}
              transition="all 0.2s"
              _hover={
                onSelectSubmission
                  ? {
                      transform: 'translateY(-2px)',
                      boxShadow: 'md',
                    }
                  : {}
              }
            >
              <VStack spacing={3} align="center">
                {/* Libber Info */}
                <Avatar
                  size="md"
                  name={submission.libber.display_name}
                />
                <VStack spacing={0}>
                  <Text fontWeight="semibold">
                    {submission.libber.display_name}
                  </Text>
                  {submission.libber.age && (
                    <Text fontSize="xs" color="gray.500">
                      Age {submission.libber.age}
                    </Text>
                  )}
                </VStack>

                {/* Word */}
                <Box
                  w="full"
                  p={3}
                  bg={bgColor}
                  borderRadius="md"
                  textAlign="center"
                >
                  <Text fontSize="2xl" fontWeight="bold" color="brand.500">
                    "{submission.word}"
                  </Text>
                </Box>

                {/* Input Method */}
                <Badge
                  colorScheme={
                    submission.input_method === 'voice' ? 'purple' : 'blue'
                  }
                >
                  {submission.input_method}
                </Badge>

                {/* Performance */}
                {submission.session.performance_score !== null && (
                  <VStack spacing={0}>
                    <Text fontSize="xs" color="gray.600">
                      Performance
                    </Text>
                    <Text fontSize="sm" fontWeight="semibold">
                      {Math.round(submission.session.performance_score * 100)}%
                    </Text>
                  </VStack>
                )}

                {/* Video Status */}
                {submission.video && (
                  <Badge
                    colorScheme={
                      submission.video.status === 'completed'
                        ? 'green'
                        : submission.video.status === 'processing'
                        ? 'yellow'
                        : 'red'
                    }
                    fontSize="xs"
                  >
                    Video: {submission.video.status}
                  </Badge>
                )}
              </VStack>
            </Box>
          ))}
        </SimpleGrid>

        {/* Combination Preview */}
        {canCombine && (
          <Box
            p={4}
            bg={useColorModeValue('blue.50', 'blue.900')}
            borderRadius="md"
            border="1px solid"
            borderColor={useColorModeValue('blue.200', 'blue.600')}
          >
            <VStack spacing={2} align="stretch">
              <HStack spacing={2}>
                <Icon as={FiZap} color="blue.500" />
                <Text fontWeight="semibold" color="blue.700">
                  Combination Preview
                </Text>
              </HStack>
              <HStack spacing={2} flexWrap="wrap">
                {displaySubmissions.map((sub, index) => (
                  <React.Fragment key={sub.id}>
                    <Text fontSize="lg" fontWeight="medium">
                      {sub.word}
                    </Text>
                    {index < displaySubmissions.length - 1 && (
                      <Text color="gray.500">+</Text>
                    )}
                  </React.Fragment>
                ))}
              </HStack>
              <Text fontSize="sm" color="blue.600">
                AI will create a fun, creative combination of these words!
              </Text>
            </VStack>
          </Box>
        )}

        {/* Help Text */}
        {!canCombine && submissions.length > 0 && (
          <Text fontSize="sm" color="gray.600" textAlign="center">
            {submissions.length < 2
              ? 'Select at least 2 submissions to combine'
              : 'Maximum 4 submissions can be combined at once'}
          </Text>
        )}
      </VStack>
    </Box>
  );
};

export default SubmissionComparison;
