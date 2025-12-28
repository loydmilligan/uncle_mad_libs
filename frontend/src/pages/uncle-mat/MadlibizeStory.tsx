/**
 * Madlibize Story Page
 * Main workflow page for converting a finalized story into a mad lib
 */
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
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
  Text,
  Spinner,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Select,
  FormControl,
  FormLabel,
} from '@chakra-ui/react';
import { FiZap, FiCheckCircle, FiUsers } from 'react-icons/fi';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { StoryWithBlanks } from '../../components/story/StoryWithBlanks';
import { BlankSuggestionList } from '../../components/story/BlankSuggestionList';
import { MadlibEditor } from '../../components/story/MadlibEditor';
import { LibberStylePreview } from '../../components/story/LibberStylePreview';
import { useMadLibStore } from '../../store/madlibStore';
import {
  useAnalyzeStory,
  useCreateMadLib,
  useMadLib,
  useSubmitMadLib,
} from '../../services/madlibService';
import { useStory, useFinalizeStory, useUpdateStory } from '../../services/storyService';
import { groupService } from '../../services/groupService';
import { StoryStatus, Group } from '../../../../shared/types';

export const MadlibizeStory: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { id: storyId } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const groupIdFromUrl = searchParams.get('groupId');

  // Load story to get groupId if not in URL
  const { data: story, isLoading: isLoadingStory } = useStory(storyId || null);

  // Use groupId from URL if available, otherwise get from story
  const groupId = groupIdFromUrl && groupIdFromUrl !== 'undefined' ? groupIdFromUrl : story?.groupId;

  const {
    analysisResults,
    selectedBlanks,
    isAnalyzing,
    currentMadLib,
    reset,
  } = useMadLibStore();

  const analyzeStory = useAnalyzeStory();
  const createMadLib = useCreateMadLib();
  const submitMadLib = useSubmitMadLib();
  const finalizeStory = useFinalizeStory();
  const updateStory = useUpdateStory();

  const [activeTab, setActiveTab] = useState(0);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  // Group selection state (for stories without a group)
  const [availableGroups, setAvailableGroups] = useState<Group[]>([]);
  const [selectedGroupId, setSelectedGroupId] = useState<string | null>(null);
  const [isLoadingGroups, setIsLoadingGroups] = useState(false);

  // Effective groupId - use selectedGroupId if story has no group
  const effectiveGroupId = groupId || selectedGroupId;

  // Load existing mad lib if we're editing
  const madlibId = searchParams.get('madlibId');
  const { data: existingMadLib, isLoading: isLoadingMadLib } = useMadLib(madlibId);

  useEffect(() => {
    // Reset store on mount
    return () => {
      reset();
    };
  }, [reset]);

  // Load available groups if story has no group
  useEffect(() => {
    if (!groupId && !story?.groupId && storyId) {
      setIsLoadingGroups(true);
      groupService.listGroups()
        .then((response) => {
          const groups = response.items || [];
          setAvailableGroups(groups);
          // Auto-select if there's only one group
          if (groups.length === 1) {
            setSelectedGroupId(groups[0].id);
          }
        })
        .catch((error) => {
          console.error('Failed to load groups:', error);
        })
        .finally(() => {
          setIsLoadingGroups(false);
        });
    }
  }, [groupId, story?.groupId, storyId]);

  useEffect(() => {
    // If we have an existing mad lib, skip to editor tab
    if (existingMadLib && !hasAnalyzed) {
      setHasAnalyzed(true);
      setActiveTab(2); // Skip to editor tab
    }
  }, [existingMadLib, hasAnalyzed]);

  const handleAnalyzeStory = async () => {
    if (!storyId) return;

    try {
      await analyzeStory.mutateAsync({
        storyId,
        params: {
          minBlanks: 10,
          maxBlanks: 20,
          includeRelational: true,
        },
      });

      setHasAnalyzed(true);
      setActiveTab(1); // Move to selection tab

      toast({
        title: 'Analysis complete',
        description: `Found ${analysisResults?.totalSuggestions || 0} potential blanks`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Analysis failed',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleCreateMadLib = async () => {
    if (!storyId || !effectiveGroupId) {
      toast({
        title: 'Missing information',
        description: 'Please select a group for this story',
        status: 'error',
        duration: 3000,
      });
      return;
    }

    if (selectedBlanks.length < 3) {
      toast({
        title: 'Not enough blanks',
        description: 'Please select at least 3 blanks',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    try {
      // If story doesn't have a group, update it first
      if (!groupId && selectedGroupId) {
        await updateStory.mutateAsync({
          storyId,
          data: { groupId: selectedGroupId },
        });
      }

      await createMadLib.mutateAsync({
        storyId,
        groupId: effectiveGroupId,
      });

      setActiveTab(2); // Move to editor tab

      toast({
        title: 'Mad lib created',
        description: 'Now you can edit and save the blanks',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error: any) {
      // Check if the error is "mad lib already exists"
      const errorMessage = error?.message || 'An error occurred';

      if (errorMessage.toLowerCase().includes('mad lib already exists')) {
        // Parse madlib ID from error message (format: "message|madlibId")
        const parts = errorMessage.split('|');
        const existingMadlibId = parts.length > 1 ? parts[1].trim() : null;

        if (existingMadlibId) {
          toast({
            title: 'Mad lib already exists',
            description: 'Loading existing mad lib...',
            status: 'info',
            duration: 2000,
          });

          // Navigate to the madlibize page with the existing madlibId
          navigate(`/uncle-mat/madlibize/${storyId}?madlibId=${existingMadlibId}&groupId=${groupId}`);
        } else {
          toast({
            title: 'Mad lib already exists',
            description: 'Please refresh the page to load the existing mad lib',
            status: 'warning',
            duration: 5000,
          });
        }
      } else {
        toast({
          title: 'Failed to create mad lib',
          description: errorMessage,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      }
    }
  };

  const handleSaveSuccess = () => {
    toast({
      title: 'Blanks saved',
      description: 'Your mad lib has been saved successfully',
      status: 'success',
      duration: 3000,
      isClosable: true,
    });
  };

  const handleSubmitMadLib = async () => {
    if (!currentMadLib?.id) {
      toast({
        title: 'No mad lib to submit',
        description: 'Please save your blanks first',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    try {
      await submitMadLib.mutateAsync(currentMadLib.id);

      toast({
        title: 'Mad lib submitted',
        description: 'Libbers can now start filling in the blanks!',
        status: 'success',
        duration: 5000,
        isClosable: true,
        icon: <FiCheckCircle />,
      });

      // Navigate back to story list or dashboard
      navigate('/uncle-mat/stories');
    } catch (error) {
      toast({
        title: 'Submission failed',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const handleFinalizeStory = async () => {
    if (!storyId) return;

    try {
      await finalizeStory.mutateAsync(storyId);

      toast({
        title: 'Story finalized',
        description: 'You can now analyze the story for madlibization',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Finalize failed',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  if (isLoadingStory || isLoadingMadLib) {
    return (
      <AppLayout>
        <Container maxW="container.xl">
          <VStack spacing={6} py={12}>
            <Spinner size="xl" color="brand.500" />
            <Text>Loading story...</Text>
          </VStack>
        </Container>
      </AppLayout>
    );
  }

  if (!story) {
    return (
      <AppLayout>
        <Container maxW="container.xl">
          <Alert status="error" borderRadius="lg">
            <AlertIcon />
            <AlertTitle>Story not found</AlertTitle>
            <AlertDescription>
              The requested story could not be found.
            </AlertDescription>
          </Alert>
        </Container>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Container maxW="container.xl">
        <PageHeader
          title="Madlibize Story"
          subtitle={`Convert "${story.title}" into an interactive mad lib`}
          action={
            <Button
              variant="outline"
              onClick={() => navigate('/uncle-mat/stories')}
            >
              Back to Stories
            </Button>
          }
        />

        <Box bg="white" borderRadius="2xl" boxShadow="md" p={8}>
          <Tabs index={activeTab} onChange={setActiveTab} isLazy>
            <TabList>
              <Tab>1. Analyze Story</Tab>
              <Tab isDisabled={!hasAnalyzed}>2. Select Blanks</Tab>
              <Tab isDisabled={!currentMadLib}>3. Edit & Submit</Tab>
            </TabList>

            <TabPanels>
              {/* Tab 1: Analyze Story */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  {/* Group Selection if story has no group AND user has multiple groups */}
                  {!groupId && !story?.groupId && availableGroups.length > 1 && (
                    <Alert status="info" borderRadius="lg">
                      <AlertIcon as={FiUsers} />
                      <Box flex={1}>
                        <AlertTitle>Select a Group</AlertTitle>
                        <AlertDescription>
                          This story needs to be assigned to a group so Libbers can access the mad lib.
                        </AlertDescription>
                        <FormControl mt={3}>
                          <FormLabel fontSize="sm">Choose a group:</FormLabel>
                          {isLoadingGroups ? (
                            <Spinner size="sm" />
                          ) : (
                            <Select
                              placeholder="Select a group..."
                              value={selectedGroupId || ''}
                              onChange={(e) => setSelectedGroupId(e.target.value || null)}
                              maxW="300px"
                            >
                              {availableGroups.map((group) => (
                                <option key={group.id} value={group.id}>
                                  {group.name}
                                </option>
                              ))}
                            </Select>
                          )}
                        </FormControl>
                      </Box>
                    </Alert>
                  )}

                  {/* Warning if no groups exist */}
                  {!groupId && !story?.groupId && !isLoadingGroups && availableGroups.length === 0 && (
                    <Alert status="warning" borderRadius="lg">
                      <AlertIcon />
                      <Box flex={1}>
                        <AlertTitle>No Groups Found</AlertTitle>
                        <AlertDescription>
                          Please create a group first in the Groups section before madlibizing a story.
                        </AlertDescription>
                      </Box>
                      <Button
                        colorScheme="brand"
                        size="sm"
                        onClick={() => navigate('/groups')}
                        ml={4}
                      >
                        Go to Groups
                      </Button>
                    </Alert>
                  )}

                  {/* Warning if story is not finalized */}
                  {story.status !== StoryStatus.FINALIZED && story.status !== StoryStatus.MADLIBIZED && (
                    <Alert status="warning" borderRadius="lg">
                      <AlertIcon />
                      <Box flex={1}>
                        <AlertTitle>Story Not Finalized</AlertTitle>
                        <AlertDescription>
                          This story is currently in {story.status} status. You must finalize the story before it can be analyzed for madlibization.
                        </AlertDescription>
                      </Box>
                      <Button
                        colorScheme="orange"
                        size="sm"
                        onClick={handleFinalizeStory}
                        isLoading={finalizeStory.isPending}
                        ml={4}
                      >
                        Finalize Story Now
                      </Button>
                    </Alert>
                  )}

                  <Box>
                    <Heading size="md" mb={3}>
                      AI-Powered Story Analysis
                    </Heading>
                    <Text color="gray.600" mb={4}>
                      Let our AI analyze your story and suggest the best positions for blanks.
                      We'll identify both traditional blanks (nouns, verbs, etc.) and relational
                      blanks (rhymes, homophones, synonyms, and antonyms).
                    </Text>

                    {/* Show which group will be used */}
                    {effectiveGroupId && (
                      <Text fontSize="sm" color="green.600" mb={4}>
                        ✓ This story will be shared with: {availableGroups.find(g => g.id === effectiveGroupId)?.name || 'Selected Group'}
                      </Text>
                    )}

                    <Button
                      leftIcon={<FiZap />}
                      colorScheme="brand"
                      size="lg"
                      onClick={handleAnalyzeStory}
                      isLoading={isAnalyzing}
                      isDisabled={
                        isAnalyzing ||
                        (story.status !== StoryStatus.FINALIZED && story.status !== StoryStatus.MADLIBIZED) ||
                        (!effectiveGroupId && availableGroups.length > 0)
                      }
                    >
                      {isAnalyzing ? 'Analyzing Story...' : 'Analyze Story with AI'}
                    </Button>

                    {/* Help text when button is disabled due to missing group */}
                    {!effectiveGroupId && availableGroups.length > 1 && (
                      <Text fontSize="sm" color="orange.500" mt={2}>
                        Please select a group above before analyzing
                      </Text>
                    )}
                  </Box>

                  {/* Story Preview */}
                  <Box pt={4}>
                    <Heading size="sm" mb={3}>
                      Story Preview
                    </Heading>
                    <StoryWithBlanks storyText={story.storyText} />
                  </Box>
                </VStack>
              </TabPanel>

              {/* Tab 2: Select Blanks */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <Box>
                    <Heading size="md" mb={2}>
                      Review and Select Blanks
                    </Heading>
                    <Text color="gray.600" mb={4}>
                      Review the AI suggestions and select at least 3 blanks for your mad lib.
                      You can see how they'll look to Libbers in the preview below.
                    </Text>
                  </Box>

                  {/* Two-column layout */}
                  <HStack spacing={6} align="start">
                    {/* Left: Suggestion List */}
                    <Box flex={1} maxH="600px" overflowY="auto">
                      <BlankSuggestionList />
                    </Box>

                    {/* Right: Libber-Style Preview */}
                    <Box flex={1}>
                      <Heading size="sm" mb={3}>
                        How Libbers Will See It
                      </Heading>
                      <LibberStylePreview
                        title={story.title}
                        storyText={story.storyText}
                        suggestions={
                          // Convert analysisResults suggestions to LibberStylePreview format
                          // Using verified charStart/charEnd positions for correct word replacement
                          (analysisResults?.suggestions || []).map((s: any) => ({
                            id: s.id,
                            originalWord: s.originalWord || s.original_word,
                            wordType: s.blankType || s.blank_type || s.wordType || 'word',
                            charStart: s.charStart ?? s.char_start,
                            charEnd: s.charEnd ?? s.char_end,
                            isSelected: selectedBlanks.some((b) => b.id === s.id),
                            hint: s.hint,
                          }))
                        }
                        selectedIds={new Set(selectedBlanks.map((b) => b.id))}
                      />
                    </Box>
                  </HStack>

                  {/* Action Button */}
                  <HStack justify="flex-end" pt={4}>
                    <Button
                      colorScheme="brand"
                      size="lg"
                      onClick={handleCreateMadLib}
                      isDisabled={selectedBlanks.length < 3}
                    >
                      Continue to Edit ({selectedBlanks.length} blanks selected)
                    </Button>
                  </HStack>
                </VStack>
              </TabPanel>

              {/* Tab 3: Edit & Submit */}
              <TabPanel>
                <VStack spacing={6} align="stretch">
                  <Box>
                    <Heading size="md" mb={2}>
                      Finalize Your Mad Lib
                    </Heading>
                    <Text color="gray.600" mb={4}>
                      Review your selections and make any final adjustments.
                      When ready, submit the mad lib to make it available to Libbers.
                    </Text>
                  </Box>

                  {/* Two-column layout: Editor on left, Preview on right */}
                  <HStack spacing={6} align="start">
                    {/* Left: Mad Lib Editor */}
                    <Box flex={1}>
                      {currentMadLib && (
                        <MadlibEditor
                          madlibId={currentMadLib.id}
                          onSaveSuccess={handleSaveSuccess}
                          onSubmitSuccess={handleSubmitMadLib}
                        />
                      )}
                    </Box>

                    {/* Right: Libber-Style Preview */}
                    <Box flex={1}>
                      <Heading size="sm" mb={3}>
                        Libber View Preview
                      </Heading>
                      <LibberStylePreview
                        title={story.title}
                        storyText={story.storyText}
                        suggestions={
                          // Convert blanks or selected blanks to preview format
                          // Using verified charStart/charEnd positions for correct word replacement
                          (currentMadLib?.blanks || selectedBlanks || []).map((b: any) => ({
                            id: b.id,
                            originalWord: b.originalWord || b.original_word,
                            wordType: b.blankType || b.blank_type || b.wordType || 'word',
                            charStart: b.charStart ?? b.char_start ?? b.positionInStory,
                            charEnd: b.charEnd ?? b.char_end ?? (b.positionInStory + (b.originalWord || b.original_word || '').length),
                            isSelected: true, // All are selected at this stage
                            hint: b.hint,
                          }))
                        }
                        selectedIds={new Set(
                          (currentMadLib?.blanks || selectedBlanks || []).map((b: any) => b.id)
                        )}
                      />
                    </Box>
                  </HStack>
                </VStack>
              </TabPanel>
            </TabPanels>
          </Tabs>
        </Box>
      </Container>
    </AppLayout>
  );
};

export default MadlibizeStory;
