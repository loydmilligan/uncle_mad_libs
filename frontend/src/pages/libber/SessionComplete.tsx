/**
 * Session Complete Page
 * Displays performance results and feedback after session completion
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  VStack,
  HStack,
  Button,
  useToast,
  Spinner,
  Center,
  Text,
  Heading,
} from '@chakra-ui/react';
import { FiHome, FiArrowRight } from 'react-icons/fi';
import { sessionService } from '../../services/sessionService';
import { SessionFeedback } from '../../components/learning/SessionFeedback';
import { SessionSummary } from '../../../../shared/types';

/**
 * Session completion page component
 */
export const SessionComplete: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const [sessionSummary, setSessionSummary] = useState<SessionSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load session data on mount
  useEffect(() => {
    if (sessionId) {
      loadSessionSummary();
    }
  }, [sessionId]);

  /**
   * Load session summary
   */
  const loadSessionSummary = async () => {
    if (!sessionId) return;

    setIsLoading(true);

    try {
      const summary = await sessionService.getSessionDetails(sessionId);
      setSessionSummary(summary);

      // Check if session is actually completed
      if (summary.status !== 'completed') {
        toast({
          title: 'Session Not Complete',
          description: 'This session has not been completed yet',
          status: 'warning',
          duration: 3000,
          isClosable: true,
        });

        // Redirect back to session
        navigate(`/libber/sessions/${sessionId}`);
      }
    } catch (error) {
      toast({
        title: 'Error Loading Results',
        description: error instanceof Error ? error.message : 'Failed to load session results',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });

      // Redirect to dashboard on error
      navigate('/libber');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Navigate to next session
   */
  const handleNextSession = async () => {
    try {
      const nextSession = await sessionService.getNextSession();

      if (nextSession) {
        navigate(`/libber/sessions/${nextSession.id}`);
      } else {
        toast({
          title: 'No More Sessions',
          description: 'You\'ve completed all available sessions!',
          status: 'info',
          duration: 3000,
          isClosable: true,
        });
        navigate('/libber');
      }
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to find next session',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  if (isLoading) {
    return (
      <Center minH="400px">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading results...</Text>
        </VStack>
      </Center>
    );
  }

  if (!sessionSummary || !sessionSummary.performanceScore) {
    return (
      <Center minH="400px">
        <VStack spacing={4}>
          <Text>Session results not available</Text>
          <Button onClick={() => navigate('/libber')}>Go to Dashboard</Button>
        </VStack>
      </Center>
    );
  }

  const feedbackMessage = getFeedbackMessage(sessionSummary.performanceScore);

  return (
    <Box p={6} maxW="800px" mx="auto">
      <VStack spacing={8} align="stretch">
        {/* Celebration Header */}
        <Box textAlign="center" pt={6}>
          <Heading size="2xl" mb={2}>
            🎉 Congratulations! 🎉
          </Heading>
          <Text fontSize="lg" color="gray.600">
            You completed Session #{sessionSummary.sessionNumber}
          </Text>
        </Box>

        {/* Feedback Component */}
        <SessionFeedback
          performanceScore={sessionSummary.performanceScore}
          feedbackMessage={feedbackMessage}
          activitiesCompleted={sessionSummary.activities.completed}
          totalActivities={sessionSummary.activities.total}
          wordsSubmitted={sessionSummary.submissions.approved}
          sessionNumber={sessionSummary.sessionNumber}
          showDetails={true}
        />

        {/* Actions */}
        <VStack spacing={3}>
          <Button
            colorScheme="brand"
            size="lg"
            w="full"
            rightIcon={<FiArrowRight />}
            onClick={handleNextSession}
          >
            Continue to Next Session
          </Button>

          <Button
            variant="outline"
            size="lg"
            w="full"
            leftIcon={<FiHome />}
            onClick={() => navigate('/libber')}
          >
            Back to Dashboard
          </Button>
        </VStack>

        {/* Additional Info */}
        <Box
          p={4}
          bg="blue.50"
          borderRadius="md"
          border="1px solid"
          borderColor="blue.200"
        >
          <Text fontSize="sm" color="blue.800" textAlign="center">
            💡 <strong>What's Next?</strong> Your words have been submitted to Uncle Mat for
            the final story. Check back soon to see your words in action!
          </Text>
        </Box>
      </VStack>
    </Box>
  );
};

/**
 * Get personalized feedback message based on score
 */
function getFeedbackMessage(score: number): string {
  if (score >= 95) {
    return 'Perfect! You\'re a true word master! Every answer was spot-on! 🌟';
  }
  if (score >= 90) {
    return 'Outstanding work! You really know your words! Keep up the amazing effort! 🎯';
  }
  if (score >= 80) {
    return 'Great job! You\'re learning so much! Your word skills are getting stronger! 💪';
  }
  if (score >= 70) {
    return 'Nice work! You\'re making good progress! Keep practicing and you\'ll be a pro! 📚';
  }
  if (score >= 60) {
    return 'Good effort! Learning takes practice. You\'re on the right track! 🚀';
  }
  return 'Nice try! Keep learning and practicing. Every session makes you better! 💫';
}

export default SessionComplete;
