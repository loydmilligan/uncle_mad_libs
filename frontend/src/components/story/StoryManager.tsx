/**
 * Story Manager Component
 * Allows Uncle Mats to manage submitted stories for a group:
 * - View all submitted madlibs
 * - Set which story is active for Libbers
 * - Delete stories with confirmation
 */
import React, { useState, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Badge,
  Icon,
  Spinner,
  Center,
  useToast,
  Radio,
  RadioGroup,
  AlertDialog,
  AlertDialogBody,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogContent,
  AlertDialogOverlay,
  useDisclosure,
  Card,
  CardBody,
  Flex,
  Progress,
  Tooltip,
  IconButton,
} from '@chakra-ui/react';
import {
  FiBook,
  FiTrash2,
  FiPlay,
  FiPause,
  FiCheck,
  FiAlertCircle,
} from 'react-icons/fi';
import { madlibApi } from '../../services/madlibService';
import { groupService } from '../../services/groupService';
import { storyApi } from '../../services/storyService';
import { MadLibListItem, MadLibStatus } from '../../../../shared/types';

interface StoryManagerProps {
  groupId: string;
  isUncleMat: boolean;
}

export const StoryManager: React.FC<StoryManagerProps> = ({
  groupId,
  isUncleMat,
}) => {
  const toast = useToast();
  const [madlibs, setMadlibs] = useState<MadLibListItem[]>([]);
  const [activeStoryId, setActiveStoryId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [storyToDelete, setStoryToDelete] = useState<MadLibListItem | null>(null);
  const { isOpen, onOpen, onClose } = useDisclosure();
  const cancelRef = React.useRef<HTMLButtonElement>(null);

  // Load madlibs and active story
  const loadData = async () => {
    try {
      setIsLoading(true);

      // Load submitted madlibs for this group
      const madlibsResponse = await madlibApi.listMadLibs({
        groupId,
        status: MadLibStatus.SUBMITTED,
      });

      // Load current active story
      const activeResponse = await groupService.getActiveStory(groupId);

      setMadlibs(madlibsResponse.items || []);
      setActiveStoryId(activeResponse.story?.id || null);
    } catch (error) {
      console.error('Failed to load story data:', error);
      toast({
        title: 'Error',
        description: 'Failed to load stories',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [groupId]);

  // Handle setting active story
  const handleSetActive = async (storyId: string | null) => {
    if (!isUncleMat) return;

    try {
      setIsSaving(true);
      await groupService.setActiveStory(groupId, storyId);
      setActiveStoryId(storyId);

      toast({
        title: storyId ? 'Story Activated' : 'Story Deactivated',
        description: storyId
          ? 'Libbers can now interact with this story'
          : 'No story is currently active for Libbers',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error: any) {
      console.error('Failed to set active story:', error);
      toast({
        title: 'Error',
        description: error.message || 'Failed to update active story',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSaving(false);
    }
  };

  // Handle delete confirmation
  const handleDeleteClick = (madlib: MadLibListItem) => {
    setStoryToDelete(madlib);
    onOpen();
  };

  // Handle actual delete
  const handleDeleteConfirm = async () => {
    if (!storyToDelete) return;

    try {
      // Delete the story via API
      await storyApi.deleteStory(storyToDelete.storyId);

      toast({
        title: 'Story Deleted',
        description: `"${storyToDelete.storyTitle || 'Story'}" has been deleted`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      // Remove from local state
      setMadlibs((prev) => prev.filter((m) => m.id !== storyToDelete.id));

      // Clear active if this was the active story
      if (activeStoryId === storyToDelete.storyId) {
        setActiveStoryId(null);
      }
    } catch (error: any) {
      toast({
        title: 'Error',
        description: error.message || 'Failed to delete story',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setStoryToDelete(null);
      onClose();
    }
  };

  // Get status badge color
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'submitted':
        return 'blue';
      case 'in_progress':
        return 'orange';
      case 'completed':
        return 'green';
      default:
        return 'gray';
    }
  };

  if (isLoading) {
    return (
      <Center py={8}>
        <Spinner size="lg" color="brand.500" />
      </Center>
    );
  }

  if (madlibs.length === 0) {
    return (
      <Box p={6} borderRadius="lg" borderWidth="1px" bg="gray.50">
        <VStack spacing={3}>
          <Icon as={FiBook} boxSize={10} color="gray.400" />
          <Text color="gray.600" textAlign="center">
            No submitted stories yet.
          </Text>
          <Text fontSize="sm" color="gray.500" textAlign="center">
            Create and madlibize stories to see them here.
          </Text>
        </VStack>
      </Box>
    );
  }

  return (
    <Box>
      <VStack spacing={4} align="stretch">
        <HStack justify="space-between" align="center">
          <Heading size="md">Story Manager</Heading>
          {activeStoryId && (
            <Badge colorScheme="green" fontSize="sm" px={3} py={1}>
              <HStack spacing={1}>
                <Icon as={FiPlay} />
                <Text>Active Story Set</Text>
              </HStack>
            </Badge>
          )}
        </HStack>

        <Text fontSize="sm" color="gray.600">
          Select which story is active for Libbers to interact with. Only one
          story can be active at a time.
        </Text>

        <RadioGroup
          value={activeStoryId || ''}
          onChange={(val) => handleSetActive(val || null)}
          isDisabled={!isUncleMat || isSaving}
        >
          <VStack spacing={3} align="stretch">
            {madlibs.map((madlib) => {
              const isActive = activeStoryId === madlib.storyId;
              const progress =
                madlib.totalBlanks > 0
                  ? Math.round(
                      (madlib.blanksCompleted / madlib.totalBlanks) * 100
                    )
                  : 0;

              return (
                <Card
                  key={madlib.id}
                  borderWidth="2px"
                  borderColor={isActive ? 'green.400' : 'gray.200'}
                  bg={isActive ? 'green.50' : 'white'}
                  _hover={{ borderColor: isActive ? 'green.500' : 'gray.300' }}
                  transition="all 0.2s"
                >
                  <CardBody p={4}>
                    <Flex gap={4} align="flex-start">
                      {/* Radio button */}
                      <Radio
                        value={madlib.storyId}
                        colorScheme="green"
                        size="lg"
                        mt={1}
                      />

                      {/* Story info */}
                      <VStack align="stretch" flex={1} spacing={2}>
                        <HStack justify="space-between">
                          <Text fontWeight="bold" fontSize="lg">
                            {madlib.storyTitle || 'Untitled Story'}
                          </Text>
                          <HStack spacing={2}>
                            <Badge colorScheme={getStatusColor(madlib.status)}>
                              {madlib.status.replace('_', ' ')}
                            </Badge>
                            {isActive && (
                              <Badge colorScheme="green">
                                <HStack spacing={1}>
                                  <Icon as={FiCheck} />
                                  <Text>Active</Text>
                                </HStack>
                              </Badge>
                            )}
                          </HStack>
                        </HStack>

                        {/* Progress bar */}
                        <Box>
                          <HStack justify="space-between" mb={1}>
                            <Text fontSize="sm" color="gray.600">
                              Blanks filled: {madlib.blanksCompleted} /{' '}
                              {madlib.totalBlanks}
                            </Text>
                            <Text fontSize="sm" color="gray.600">
                              {progress}%
                            </Text>
                          </HStack>
                          <Progress
                            value={progress}
                            size="sm"
                            colorScheme={progress === 100 ? 'green' : 'blue'}
                            borderRadius="full"
                          />
                        </Box>

                        {/* Metadata */}
                        <HStack spacing={4} fontSize="xs" color="gray.500">
                          <Text>
                            Created:{' '}
                            {new Date(madlib.createdAt).toLocaleDateString()}
                          </Text>
                          {madlib.submittedAt && (
                            <Text>
                              Submitted:{' '}
                              {new Date(madlib.submittedAt).toLocaleDateString()}
                            </Text>
                          )}
                        </HStack>
                      </VStack>

                      {/* Delete button */}
                      {isUncleMat && (
                        <Tooltip label="Delete story" placement="top">
                          <IconButton
                            aria-label="Delete story"
                            icon={<FiTrash2 />}
                            colorScheme="red"
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.preventDefault();
                              e.stopPropagation();
                              handleDeleteClick(madlib);
                            }}
                          />
                        </Tooltip>
                      )}
                    </Flex>
                  </CardBody>
                </Card>
              );
            })}

            {/* Clear active option */}
            {activeStoryId && isUncleMat && (
              <Button
                variant="outline"
                colorScheme="gray"
                size="sm"
                leftIcon={<FiPause />}
                onClick={() => handleSetActive(null)}
                isLoading={isSaving}
                alignSelf="flex-start"
              >
                Clear Active Story
              </Button>
            )}
          </VStack>
        </RadioGroup>
      </VStack>

      {/* Delete Confirmation Dialog */}
      <AlertDialog
        isOpen={isOpen}
        leastDestructiveRef={cancelRef}
        onClose={onClose}
      >
        <AlertDialogOverlay>
          <AlertDialogContent>
            <AlertDialogHeader fontSize="lg" fontWeight="bold">
              <HStack>
                <Icon as={FiAlertCircle} color="red.500" />
                <Text>Delete Story</Text>
              </HStack>
            </AlertDialogHeader>

            <AlertDialogBody>
              Are you sure you want to delete "
              <strong>{storyToDelete?.storyTitle || 'this story'}</strong>"?
              <Text mt={2} fontSize="sm" color="gray.600">
                This action cannot be undone. All blanks and submissions will be
                permanently deleted.
              </Text>
            </AlertDialogBody>

            <AlertDialogFooter>
              <Button ref={cancelRef} onClick={onClose}>
                Cancel
              </Button>
              <Button colorScheme="red" onClick={handleDeleteConfirm} ml={3}>
                Delete
              </Button>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialogOverlay>
      </AlertDialog>
    </Box>
  );
};

export default StoryManager;
