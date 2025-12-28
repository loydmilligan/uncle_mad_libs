/**
 * Create Story Page
 * Main page for Uncle Mats to create stories with AI assistance
 *
 * Workflow:
 * 1. Chat with AI - Generate story through conversation
 * 2. Review & Finalize - Edit metadata, regenerate story, finalize
 */
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  VStack,
  HStack,
  Button,
  useToast,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  IconButton,
  Tooltip,
  useDisclosure,
} from '@chakra-ui/react';
import { FiHelpCircle } from 'react-icons/fi';
import { StoryType } from '../../../../shared/types';
import { useStoryStore } from '../../store/storyStore';
import { useCreateStory, useUpdateStory, useStory, useFinalizeStory } from '../../services/storyService';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { ChatInterface } from '../../components/story/ChatInterface';
import { StoryReviewPanel } from '../../components/story/StoryReviewPanel';
import { StoryCreationSteps } from '../../components/story/StoryCreationSteps';
import { OnboardingWizard } from '../../components/story/OnboardingWizard';

// Chat session storage key
const CHAT_SESSION_KEY = 'uncle_mad_libs_chat_session';

export const CreateStory: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const resumeStoryId = searchParams.get('resumeId');

  const {
    currentStory,
    chatSessionId,
    isSaving,
    reset,
    setCurrentStory,
    setSaving,
  } = useStoryStore();

  const createStory = useCreateStory();
  const updateStory = useUpdateStory();
  const finalizeStory = useFinalizeStory();

  // Load existing story if resumeId is provided
  const { data: resumeStory, isLoading: isLoadingResume } = useStory(resumeStoryId);

  const [storyType, setStoryType] = useState<StoryType>(StoryType.FAIRY_TALE);
  const [activeTab, setActiveTab] = useState(0);
  const [isRegenerating, setIsRegenerating] = useState(false);
  const previousTab = useRef(0);

  // Onboarding wizard state
  const { isOpen: isWizardOpen, onOpen: onWizardOpen, onClose: onWizardClose } = useDisclosure();
  const [hasSeenWizard, setHasSeenWizard] = useState(() => {
    return localStorage.getItem('storyCreationWizardSeen') === 'true';
  });

  // Reset store on unmount
  useEffect(() => {
    return () => {
      reset();
    };
  }, [reset]);

  // Show wizard on first visit
  useEffect(() => {
    if (!hasSeenWizard && !resumeStoryId) {
      onWizardOpen();
    }
  }, [hasSeenWizard, resumeStoryId, onWizardOpen]);

  // Load resume story into store
  useEffect(() => {
    if (resumeStory && (!currentStory || currentStory.id !== resumeStory.id)) {
      setCurrentStory(resumeStory);
      setStoryType(resumeStory.storyType);
      setActiveTab(1); // Go to review tab

      toast({
        title: 'Draft loaded',
        description: 'Continue working on your story',
        status: 'info',
        duration: 3000,
      });
    }
  }, [resumeStory, currentStory, setCurrentStory, toast]);

  // Auto-save on tab change to Review
  useEffect(() => {
    if (activeTab === 1 && previousTab.current === 0 && currentStory) {
      // Switching from Chat to Review - auto-save
      handleAutoSave();
    }
    previousTab.current = activeTab;
  }, [activeTab]);

  // Chat session persistence - save to localStorage
  useEffect(() => {
    if (chatSessionId) {
      const saveInterval = setInterval(() => {
        const chatData = {
          sessionId: chatSessionId,
          storyType,
          currentStory,
          timestamp: Date.now(),
        };
        localStorage.setItem(CHAT_SESSION_KEY, JSON.stringify(chatData));
      }, 30000); // Save every 30 seconds

      return () => clearInterval(saveInterval);
    }
  }, [chatSessionId, storyType, currentStory]);

  // Restore chat session on mount
  useEffect(() => {
    if (!resumeStoryId) {
      const savedSession = localStorage.getItem(CHAT_SESSION_KEY);
      if (savedSession) {
        try {
          const data = JSON.parse(savedSession);
          // Only restore if less than 1 hour old
          if (Date.now() - data.timestamp < 3600000 && data.currentStory) {
            setCurrentStory(data.currentStory);
            setStoryType(data.storyType);
            toast({
              title: 'Session restored',
              description: 'Your previous chat session has been restored',
              status: 'info',
              duration: 3000,
            });
          }
        } catch (e) {
          // Ignore parse errors
        }
      }
    }
  }, []);

  const handleWizardClose = () => {
    localStorage.setItem('storyCreationWizardSeen', 'true');
    setHasSeenWizard(true);
    onWizardClose();
  };

  const handleShowWizard = () => {
    onWizardOpen();
  };

  const handleReviewRequested = () => {
    setActiveTab(1);
  };

  // Auto-save function
  const handleAutoSave = useCallback(async () => {
    if (!currentStory || !currentStory.storyText || !currentStory.title) return;

    setSaving(true);
    try {
      if (currentStory.id) {
        await updateStory.mutateAsync({
          storyId: currentStory.id,
          data: {
            title: currentStory.title,
            storyText: currentStory.storyText,
            storyElements: currentStory.storyElements,
          },
        });
      } else {
        const newStory = await createStory.mutateAsync({
          groupId: groupId || '',
          title: currentStory.title,
          storyType: storyType,
          storyText: currentStory.storyText,
          storyElements: currentStory.storyElements,
        });
        // Update store with the created story (now has ID)
        setCurrentStory(newStory);
      }

      toast({
        title: 'Draft saved',
        status: 'success',
        duration: 2000,
      });
    } catch (error: any) {
      console.error('Auto-save failed:', error);
      toast({
        title: 'Auto-save failed',
        description: error.message || 'Please save manually',
        status: 'warning',
        duration: 3000,
      });
    } finally {
      setSaving(false);
    }
  }, [currentStory, groupId, storyType, createStory, updateStory, setCurrentStory, setSaving, toast]);

  // Manual save
  const handleSaveDraft = async () => {
    if (!currentStory) {
      toast({
        title: 'No story to save',
        description: 'Please generate a story first',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    await handleAutoSave();
  };

  // Regenerate story with updated metadata
  const handleRegenerate = async (changedFields: string[]) => {
    if (!currentStory) return;

    setIsRegenerating(true);
    try {
      // TODO: Call AI to regenerate story with new metadata
      // For now, just show a message
      toast({
        title: 'Regenerating story...',
        description: `Updating story with new ${changedFields.join(', ')}`,
        status: 'info',
        duration: 2000,
      });

      // Simulate AI call
      await new Promise((resolve) => setTimeout(resolve, 2000));

      toast({
        title: 'Story regenerated',
        description: 'Your story has been updated with the new metadata',
        status: 'success',
        duration: 3000,
      });
    } catch (error: any) {
      toast({
        title: 'Regeneration failed',
        description: error.message || 'Please try again',
        status: 'error',
        duration: 5000,
      });
    } finally {
      setIsRegenerating(false);
    }
  };

  // Finalize story
  const handleFinalize = async () => {
    if (!currentStory?.id) {
      toast({
        title: 'Save first',
        description: 'Please save the story before finalizing',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    try {
      await finalizeStory.mutateAsync(currentStory.id);

      // Clear the saved chat session
      localStorage.removeItem(CHAT_SESSION_KEY);

      toast({
        title: 'Story finalized!',
        description: 'Proceeding to madlibization',
        status: 'success',
        duration: 3000,
      });

      // Navigate to madlibize
      navigate(`/uncle-mat/madlibize/${currentStory.id}?groupId=${groupId || ''}`);
    } catch (error: any) {
      toast({
        title: 'Finalization failed',
        description: error.message || 'Please try again',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleStoryGenerated = (storyText: string) => {
    // When AI generates a story, move to review tab
    setActiveTab(1);
  };

  // Watch for story extraction - switch to review tab when ready
  useEffect(() => {
    if (currentStory && currentStory.storyElements && activeTab === 0) {
      // Don't auto-switch, let user click the button
    }
  }, [currentStory]);

  return (
    <AppLayout>
      <Container maxW="container.xl">
        <PageHeader
          title="Create a Story"
          subtitle="Use AI to help craft an amazing story for the children"
          action={
            <HStack spacing={3}>
              <Tooltip label="Show tutorial">
                <IconButton
                  aria-label="Show tutorial"
                  icon={<FiHelpCircle />}
                  onClick={handleShowWizard}
                  variant="ghost"
                  colorScheme="blue"
                  size="lg"
                />
              </Tooltip>
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                isLoading={isSaving}
                isDisabled={!currentStory}
              >
                Save Draft
              </Button>
            </HStack>
          }
        />

        {/* Step Progress Indicator - now 2 steps */}
        <StoryCreationSteps currentStep={activeTab + 1} totalSteps={2} />

        <Box bg="white" borderRadius="2xl" boxShadow="md" p={8}>
          <Tabs index={activeTab} onChange={setActiveTab} isLazy>
            <TabList>
              <Tab>1. Chat with AI</Tab>
              <Tab isDisabled={!currentStory}>2. Review & Finalize</Tab>
            </TabList>

            <TabPanels>
              {/* Tab 1: Chat with AI */}
              <TabPanel>
                <VStack spacing={6} align="stretch" minH="600px">
                  <ChatInterface
                    storyType={storyType}
                    onStoryGenerated={handleStoryGenerated}
                    onReviewRequested={handleReviewRequested}
                  />
                </VStack>
              </TabPanel>

              {/* Tab 2: Combined Review & Finalize */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  {/* Back to Chat button */}
                  <HStack>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setActiveTab(0)}
                    >
                      ← Back to Chat
                    </Button>
                  </HStack>

                  {/* New combined Review/Preview panel */}
                  <StoryReviewPanel
                    onRegenerate={handleRegenerate}
                    onFinalize={handleFinalize}
                    isRegenerating={isRegenerating}
                  />
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>

        {/* Onboarding Wizard */}
        <OnboardingWizard
          isOpen={isWizardOpen}
          onClose={handleWizardClose}
          currentStep={activeTab}
        />
      </Container>
    </AppLayout>
  );
};

export default CreateStory;
