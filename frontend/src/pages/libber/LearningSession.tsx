/**
 * Learning Session Page
 * Main page for Libber to complete learning activities and submit words
 */
import React, { useState, useEffect } from 'react';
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
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
} from '@chakra-ui/react';
import { FiArrowLeft, FiCheck } from 'react-icons/fi';
import { useSessionStore } from '../../store/sessionStore';
import { sessionService } from '../../services/sessionService';
import { SessionOverview } from '../../components/learning/SessionOverview';
import { BlankExplainer } from '../../components/learning/BlankExplainer';
import { WordExamples } from '../../components/learning/WordExamples';
import { VoiceInput } from '../../components/audio/VoiceInput';
import { ActivityType } from '../../../../shared/types';

/**
 * Learning session page component
 */
export const LearningSession: React.FC = () => {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const {
    currentSession,
    sessionSummary,
    activities,
    currentActivity,
    setCurrentSession,
    setSessionSummary,
    setActivities,
    setCurrentActivity,
    isLoadingSession,
    setLoadingSession,
    reset,
  } = useSessionStore();

  const [currentWordInput, setCurrentWordInput] = useState('');
  const [activeTab, setActiveTab] = useState(0);

  // Load session data on mount
  useEffect(() => {
    if (sessionId) {
      loadSessionData();
    }

    return () => reset();
  }, [sessionId]);

  /**
   * Load session data
   */
  const loadSessionData = async () => {
    if (!sessionId) return;

    setLoadingSession(true);

    try {
      // Load session summary
      const summary = await sessionService.getSessionDetails(sessionId);
      setSessionSummary(summary);

      // Load activities
      const activitiesData = await sessionService.getActivities(sessionId);
      setActivities(activitiesData.items);

      // Set first incomplete activity as current
      const firstIncomplete = activitiesData.items.find(
        (a) => a.completionStatus === 'pending'
      );
      if (firstIncomplete) {
        setCurrentActivity(firstIncomplete);
      }
    } catch (error) {
      toast({
        title: 'Error Loading Session',
        description: error instanceof Error ? error.message : 'Failed to load session',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setLoadingSession(false);
    }
  };

  /**
   * Handle word submission
   */
  const handleSubmitWord = async () => {
    if (!sessionId || !currentWordInput.trim()) {
      toast({
        title: 'Empty Word',
        description: 'Please enter a word',
        status: 'warning',
        duration: 2000,
      });
      return;
    }

    try {
      const blankId = activities[0]?.blankId; // Simplified - should get from current context

      const result = await sessionService.submitWordText(sessionId, {
        blankId,
        word: currentWordInput,
      });

      toast({
        title: 'Word Submitted!',
        description: result.message,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      setCurrentWordInput('');
      await loadSessionData(); // Reload to get updated progress
    } catch (error) {
      toast({
        title: 'Submission Failed',
        description: error instanceof Error ? error.message : 'Failed to submit word',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  /**
   * Handle voice submission
   */
  const handleVoiceSubmit = async (audioBlob: Blob) => {
    if (!sessionId) return;

    try {
      const blankId = activities[0]?.blankId;

      const result = await sessionService.submitWordVoice(sessionId, blankId, audioBlob);

      toast({
        title: 'Voice Submitted!',
        description: `Transcribed: "${result.transcription}" (${Math.round(result.confidence * 100)}% confident)`,
        status: 'success',
        duration: 4000,
        isClosable: true,
      });

      await loadSessionData();
    } catch (error) {
      toast({
        title: 'Voice Submission Failed',
        description: error instanceof Error ? error.message : 'Failed to submit voice',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  /**
   * Complete session
   */
  const handleCompleteSession = async () => {
    if (!sessionId) return;

    try {
      const result = await sessionService.completeSession(sessionId, {});

      toast({
        title: 'Session Complete!',
        description: 'Great job! See your results.',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      // Navigate to completion page
      navigate(`/libber/sessions/${sessionId}/complete`);
    } catch (error) {
      toast({
        title: 'Cannot Complete Session',
        description: error instanceof Error ? error.message : 'Requirements not met',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  if (isLoadingSession) {
    return (
      <Center minH="400px">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading session...</Text>
        </VStack>
      </Center>
    );
  }

  if (!sessionSummary) {
    return (
      <Center minH="400px">
        <Text>Session not found</Text>
      </Center>
    );
  }

  return (
    <Box p={6} maxW="1200px" mx="auto">
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <Button
            leftIcon={<FiArrowLeft />}
            variant="ghost"
            onClick={() => navigate('/libber')}
          >
            Back to Dashboard
          </Button>

          {sessionSummary.readyForCompletion && (
            <Button
              colorScheme="green"
              rightIcon={<FiCheck />}
              onClick={handleCompleteSession}
            >
              Complete Session
            </Button>
          )}
        </HStack>

        {/* Session Overview */}
        <SessionOverview summary={sessionSummary} />

        {/* Learning Content */}
        <Tabs index={activeTab} onChange={setActiveTab} colorScheme="brand">
          <TabList>
            <Tab>Learn</Tab>
            <Tab>Practice</Tab>
            <Tab>Submit Word</Tab>
          </TabList>

          <TabPanels>
            {/* Learn Tab */}
            <TabPanel>
              {currentActivity && (
                <VStack spacing={6}>
                  {currentActivity.activityType === ActivityType.DEFINITION && (
                    <BlankExplainer
                      blankType={currentActivity.blankType}
                      definition={currentActivity.activityData.definition || ''}
                      examples={currentActivity.activityData.examples || []}
                      referenceWord={currentActivity.activityData.referenceWord}
                    />
                  )}

                  {currentActivity.activityType === ActivityType.EXAMPLES && (
                    <WordExamples
                      blankType={currentActivity.blankType}
                      examples={currentActivity.activityData.examples || []}
                      userPrompt={currentActivity.activityData.userPrompt}
                    />
                  )}
                </VStack>
              )}
            </TabPanel>

            {/* Practice Tab */}
            <TabPanel>
              <Center minH="300px">
                <Text color="gray.600">Mini-games coming soon!</Text>
              </Center>
            </TabPanel>

            {/* Submit Word Tab */}
            <TabPanel>
              <VStack spacing={6} maxW="600px" mx="auto">
                <Box w="full">
                  <Text fontSize="lg" fontWeight="semibold" mb={4}>
                    Submit Your Word
                  </Text>

                  <VStack spacing={4}>
                    <Input
                      value={currentWordInput}
                      onChange={(e) => setCurrentWordInput(e.target.value)}
                      placeholder="Enter your word..."
                      size="lg"
                      onKeyPress={(e) => {
                        if (e.key === 'Enter') {
                          handleSubmitWord();
                        }
                      }}
                    />

                    <Button
                      colorScheme="blue"
                      size="lg"
                      w="full"
                      onClick={handleSubmitWord}
                    >
                      Submit Text
                    </Button>

                    <Text fontSize="sm" color="gray.600">
                      — OR —
                    </Text>

                    <VoiceInput
                      onRecordingComplete={handleVoiceSubmit}
                      autoTranscribe={false}
                    />
                  </VStack>
                </Box>
              </VStack>
            </TabPanel>
          </TabPanels>
        </Tabs>
      </VStack>
    </Box>
  );
};

export default LearningSession;
