/**
 * Create Story Page
 * Main page for Uncle Mats to create stories with AI assistance
 */
import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Button,
  useToast,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
} from '@chakra-ui/react';
import { StoryType } from '../../../../shared/types';
import { useStoryStore } from '../../store/storyStore';
import { useCreateStory, useUpdateStory, useStory } from '../../services/storyService';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { ChatInterface } from '../../components/story/ChatInterface';
import { StoryElementsForm } from '../../components/story/StoryElementsForm';
import { StoryPreview } from '../../components/story/StoryPreview';

export const CreateStory: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');
  const resumeStoryId = searchParams.get('resumeId'); // For resuming draft editing

  const {
    currentStory,
    chatSessionId,
    isSaving,
    reset,
    setCurrentStory,
  } = useStoryStore();

  const createStory = useCreateStory();
  const updateStory = useUpdateStory();

  // Load existing story if resumeId is provided
  const { data: resumeStory, isLoading: isLoadingResume } = useStory(resumeStoryId);

  const [storyType, setStoryType] = useState<StoryType>(StoryType.FAIRY_TALE);
  const [activeTab, setActiveTab] = useState(0);
  const [autoSaveEnabled, setAutoSaveEnabled] = useState(true);

  useEffect(() => {
    // Reset store on mount
    return () => {
      reset();
    };
  }, [reset]);

  // Load resume story into store
  useEffect(() => {
    if (resumeStory && (!currentStory || currentStory.id !== resumeStory.id)) {
      setCurrentStory(resumeStory);
      setStoryType(resumeStory.storyType);
      // Skip to review tab if resuming
      setActiveTab(1);

      toast({
        title: 'Draft loaded',
        description: 'Continue working on your story',
        status: 'info',
        duration: 3000,
      });
    }
  }, [resumeStory, currentStory, setCurrentStory, toast]);

  // Auto-save functionality
  useEffect(() => {
    if (!autoSaveEnabled || !currentStory) return;

    const autoSaveTimer = setTimeout(async () => {
      // Only auto-save if there's a story with content
      if (currentStory.storyText && currentStory.title) {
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
            await createStory.mutateAsync({
              groupId: groupId || '',
              title: currentStory.title,
              storyType: storyType,
              storyText: currentStory.storyText,
              storyElements: currentStory.storyElements,
            });
          }
        } catch (error) {
          console.error('Auto-save failed:', error);
        }
      }
    }, 5000); // Auto-save after 5 seconds of inactivity

    return () => clearTimeout(autoSaveTimer);
  }, [currentStory, autoSaveEnabled, groupId, storyType, createStory, updateStory]);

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

    try {
      if (currentStory.id) {
        // Update existing
        await updateStory.mutateAsync({
          storyId: currentStory.id,
          data: {
            title: currentStory.title,
            storyText: currentStory.storyText,
            storyElements: currentStory.storyElements,
          },
        });

        toast({
          title: 'Story saved',
          description: 'Your changes have been saved',
          status: 'success',
          duration: 3000,
        });
      } else {
        // Create new
        await createStory.mutateAsync({
          groupId: groupId || '',
          title: currentStory.title,
          storyType: storyType,
          storyText: currentStory.storyText,
          storyElements: currentStory.storyElements,
        });

        toast({
          title: 'Story created',
          description: 'Your story has been saved as a draft',
          status: 'success',
          duration: 3000,
        });
      }
    } catch (error: any) {
      toast({
        title: 'Save failed',
        description: error.message || 'Failed to save story',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleFinalize = () => {
    if (currentStory?.id) {
      navigate(`/uncle-mat/stories/${currentStory.id}/edit`);
    }
  };

  const handleStoryGenerated = (storyText: string) => {
    // When AI generates a story, extract elements and move to next tab
    // This will be triggered from ChatInterface
    setActiveTab(1);
  };

  return (
    <AppLayout>
      <Container maxW="container.xl">
        <PageHeader
          title="Create a Story"
          subtitle="Use AI to help craft an amazing story for the children"
          action={
            <HStack spacing={3}>
              <Button
                variant="outline"
                onClick={handleSaveDraft}
                isLoading={isSaving}
                isDisabled={!currentStory}
              >
                Save Draft
              </Button>
              <Button
                variant="solid"
                colorScheme="brand"
                onClick={handleFinalize}
                isDisabled={!currentStory?.id}
              >
                Edit & Finalize
              </Button>
            </HStack>
          }
        />

        <Box bg="white" borderRadius="2xl" boxShadow="md" p={8}>
          <Tabs index={activeTab} onChange={setActiveTab} isLazy>
            <TabList>
              <Tab>1. Chat with AI</Tab>
              <Tab isDisabled={!currentStory}>2. Review Story</Tab>
              <Tab isDisabled={!currentStory}>3. Preview</Tab>
            </TabList>

            <TabPanels>
              <TabPanel>
                <VStack spacing={6} align="stretch" minH="600px">
                  <ChatInterface
                    storyType={storyType}
                    onStoryGenerated={handleStoryGenerated}
                  />
                </VStack>
              </TabPanel>

              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <Heading size="md">Review and Edit Story Elements</Heading>
                  <StoryElementsForm onSave={handleSaveDraft} />
                </VStack>
              </TabPanel>

              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <StoryPreview showElements={true} showMetadata={false} />
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Container>
    </AppLayout>
  );
};

export default CreateStory;
