/**
 * Edit Story Page
 * Page for editing and finalizing stories
 */
import React, { useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Button,
  useToast,
  Text,
  Badge,
} from '@chakra-ui/react';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { useStory, useUpdateStory, useFinalizeStory } from '../../services/storyService';
import { useStoryStore } from '../../store/storyStore';
import { StoryStatus } from '../../../../shared/types';
import { StoryElementsForm } from '../../components/story/StoryElementsForm';
import { StoryPreview } from '../../components/story/StoryPreview';

export const EditStory: React.FC = () => {
  const { storyId } = useParams<{ storyId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const { currentStory, isSaving, setCurrentStory } = useStoryStore();
  const { data: story, isLoading } = useStory(storyId || null);
  const updateStory = useUpdateStory();
  const finalizeStory = useFinalizeStory();

  // Load story into store when fetched
  useEffect(() => {
    if (story && (!currentStory || currentStory.id !== story.id)) {
      setCurrentStory(story);
    }
  }, [story, currentStory, setCurrentStory]);

  const handleSave = async () => {
    if (!currentStory || !storyId) return;

    try {
      await updateStory.mutateAsync({
        storyId,
        data: {
          title: currentStory.title,
          storyText: currentStory.storyText,
          storyElements: currentStory.storyElements,
        },
      });

      toast({
        title: 'Story updated',
        description: 'Your changes have been saved',
        status: 'success',
        duration: 3000,
      });
    } catch (error: any) {
      toast({
        title: 'Update failed',
        description: error.message || 'Failed to update story',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleFinalize = async () => {
    if (!storyId) return;

    try {
      await finalizeStory.mutateAsync(storyId);

      toast({
        title: 'Story finalized',
        description: 'Your story is now ready for madlibization',
        status: 'success',
        duration: 3000,
      });

      navigate('/uncle-mat/stories');
    } catch (error: any) {
      toast({
        title: 'Finalize failed',
        description: error.message || 'Failed to finalize story',
        status: 'error',
        duration: 5000,
      });
    }
  };

  if (isLoading) {
    return (
      <AppLayout>
        <Container maxW="container.xl">
          <Text>Loading story...</Text>
        </Container>
      </AppLayout>
    );
  }

  if (!story) {
    return (
      <AppLayout>
        <Container maxW="container.xl">
          <Text>Story not found</Text>
        </Container>
      </AppLayout>
    );
  }

  const canEdit = story.status === StoryStatus.DRAFT;

  return (
    <AppLayout>
      <Container maxW="container.xl">
        <PageHeader
          title="Edit Story"
          subtitle={story.title}
          action={
            <HStack spacing={3}>
              <Badge
                colorScheme={
                  story.status === StoryStatus.DRAFT
                    ? 'gray'
                    : story.status === StoryStatus.FINALIZED
                    ? 'green'
                    : 'blue'
                }
                fontSize="md"
                px={3}
                py={1}
              >
                {story.status}
              </Badge>
              {canEdit && (
                <>
                  <Button
                    variant="outline"
                    onClick={handleSave}
                    isLoading={isSaving}
                  >
                    Save Changes
                  </Button>
                  <Button
                    variant="solid"
                    colorScheme="brand"
                    onClick={handleFinalize}
                  >
                    Finalize Story
                  </Button>
                </>
              )}
            </HStack>
          }
        />

        <VStack spacing={6} align="stretch">
          <Box bg="white" borderRadius="2xl" boxShadow="md" p={8}>
            <Heading size="md" mb={4}>
              Story Elements
            </Heading>
            <StoryElementsForm onSave={handleSave} readOnly={!canEdit} />
          </Box>

          <Box bg="white" borderRadius="2xl" boxShadow="md" p={8}>
            <Heading size="md" mb={4}>
              Story Preview
            </Heading>
            <StoryPreview showElements={true} showMetadata={false} />
          </Box>
        </VStack>
      </Container>
    </AppLayout>
  );
};

export default EditStory;
