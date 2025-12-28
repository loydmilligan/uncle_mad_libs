/**
 * Draft Stories List Page
 * Shows all draft and finalized (ready to madlibize) stories for the Uncle Mat
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  VStack,
  HStack,
  Button,
  Text,
  Badge,
  Card,
  CardBody,
  CardHeader,
  SimpleGrid,
  IconButton,
  useToast,
  Spinner,
  Center,
} from '@chakra-ui/react';
import { FiEdit2, FiTrash2, FiPlus, FiZap, FiArrowRight } from 'react-icons/fi';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { useDraftStories, useDeleteStory } from '../../services/storyService';
import { StoryType, StoryStatus } from '../../../../shared/types';

export const DraftStories: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const [page, setPage] = useState(1);

  const { data: draftsData, isLoading, refetch } = useDraftStories({ page, perPage: 12 });
  const deleteStory = useDeleteStory();

  const handleEditStory = (storyId: string) => {
    navigate(`/uncle-mat/edit-story/${storyId}`);
  };

  const handleContinueToMadlibize = (storyId: string, groupId: string) => {
    navigate(`/uncle-mat/madlibize/${storyId}?groupId=${groupId}`);
  };

  const handleResumeEditing = (storyId: string) => {
    navigate(`/uncle-mat/stories/create?resumeId=${storyId}`);
  };

  const handleDeleteStory = async (storyId: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) {
      return;
    }

    try {
      await deleteStory.mutateAsync(storyId);
      toast({
        title: 'Story deleted',
        description: 'The draft has been removed',
        status: 'success',
        duration: 3000,
      });
      refetch();
    } catch (error: any) {
      toast({
        title: 'Delete failed',
        description: error.message || 'Failed to delete story',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleCreateNew = () => {
    navigate('/uncle-mat/create-story');
  };

  if (isLoading) {
    return (
      <AppLayout>
        <Container maxW="container.xl">
          <Center h="400px">
            <VStack spacing={4}>
              <Spinner size="xl" color="brand.500" />
              <Text color="gray.500">Loading your drafts...</Text>
            </VStack>
          </Center>
        </Container>
      </AppLayout>
    );
  }

  const drafts = draftsData?.items || [];
  const total = draftsData?.total || 0;

  return (
    <AppLayout>
      <Container maxW="container.xl">
        <PageHeader
          title="My Stories"
          subtitle={`${total} stor${total !== 1 ? 'ies' : 'y'} in progress`}
          action={
            <Button
              leftIcon={<FiPlus />}
              colorScheme="brand"
              onClick={handleCreateNew}
            >
              Create New Story
            </Button>
          }
        />

        {drafts.length === 0 ? (
          <Box
            bg="white"
            borderRadius="2xl"
            boxShadow="md"
            p={12}
            textAlign="center"
          >
            <Text fontSize="lg" color="gray.500" mb={4}>
              No draft stories yet
            </Text>
            <Text color="gray.400" mb={6}>
              Create your first story using AI assistance
            </Text>
            <Button
              leftIcon={<FiPlus />}
              colorScheme="brand"
              size="lg"
              onClick={handleCreateNew}
            >
              Create Your First Story
            </Button>
          </Box>
        ) : (
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
            {drafts.map((story) => {
              const isDraft = story.status === StoryStatus.DRAFT || story.status === 'draft';
              const isFinalized = story.status === StoryStatus.FINALIZED || story.status === 'finalized';

              return (
                <Card
                  key={story.id}
                  variant="outline"
                  borderColor={isFinalized ? 'green.200' : undefined}
                  bg={isFinalized ? 'green.50' : undefined}
                  _hover={{ boxShadow: 'lg', transform: 'translateY(-2px)' }}
                  transition="all 0.2s"
                >
                  <CardHeader>
                    <HStack justify="space-between" align="start">
                      <VStack align="start" spacing={1} flex={1}>
                        <Heading size="md" noOfLines={2}>
                          {story.title}
                        </Heading>
                        <HStack spacing={2}>
                          <Badge colorScheme="purple" fontSize="xs">
                            {story.storyType.replace('_', ' ').toUpperCase()}
                          </Badge>
                          {isDraft ? (
                            <Badge colorScheme="gray" fontSize="xs">
                              DRAFT
                            </Badge>
                          ) : (
                            <Badge colorScheme="green" fontSize="xs">
                              READY TO MADLIBIZE
                            </Badge>
                          )}
                        </HStack>
                      </VStack>
                    </HStack>
                  </CardHeader>

                  <CardBody pt={0}>
                    <VStack align="stretch" spacing={3}>
                      <Text fontSize="sm" color="gray.600" noOfLines={3}>
                        {story.storyText?.substring(0, 150) || 'No content yet'}...
                      </Text>

                      <Text fontSize="xs" color="gray.500">
                        Last updated: {new Date(story.updatedAt || story.createdAt).toLocaleDateString()}
                      </Text>

                      <HStack spacing={2}>
                        {isFinalized ? (
                          <>
                            <Button
                              size="sm"
                              colorScheme="green"
                              leftIcon={<FiZap />}
                              onClick={() => handleContinueToMadlibize(story.id, story.groupId)}
                              flex={1}
                            >
                              Madlibize
                            </Button>
                            <IconButton
                              aria-label="Delete story"
                              icon={<FiTrash2 />}
                              size="sm"
                              variant="ghost"
                              colorScheme="red"
                              onClick={() => handleDeleteStory(story.id, story.title)}
                            />
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              colorScheme="brand"
                              leftIcon={<FiArrowRight />}
                              onClick={() => handleResumeEditing(story.id)}
                              flex={1}
                            >
                              Continue
                            </Button>
                            <IconButton
                              aria-label="Delete story"
                              icon={<FiTrash2 />}
                              size="sm"
                              variant="ghost"
                              colorScheme="red"
                              onClick={() => handleDeleteStory(story.id, story.title)}
                            />
                          </>
                        )}
                      </HStack>
                    </VStack>
                  </CardBody>
                </Card>
              );
            })}
          </SimpleGrid>
        )}

        {/* Pagination */}
        {total > 12 && (
          <HStack justify="center" mt={8} spacing={2}>
            <Button
              onClick={() => setPage(page - 1)}
              isDisabled={page === 1}
              variant="outline"
            >
              Previous
            </Button>
            <Text>
              Page {page} of {Math.ceil(total / 12)}
            </Text>
            <Button
              onClick={() => setPage(page + 1)}
              isDisabled={page >= Math.ceil(total / 12)}
              variant="outline"
            >
              Next
            </Button>
          </HStack>
        )}
      </Container>
    </AppLayout>
  );
};

export default DraftStories;
