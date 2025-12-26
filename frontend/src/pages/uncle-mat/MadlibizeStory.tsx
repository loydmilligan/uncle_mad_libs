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
} from '@chakra-ui/react';
import { FiZap, FiCheckCircle } from 'react-icons/fi';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { StoryWithBlanks } from '../../components/story/StoryWithBlanks';
import { BlankSuggestionList } from '../../components/story/BlankSuggestionList';
import { MadlibEditor } from '../../components/story/MadlibEditor';
import { useMadLibStore } from '../../store/madlibStore';
import {
  useAnalyzeStory,
  useCreateMadLib,
  useMadLib,
  useSubmitMadLib,
} from '../../services/madlibService';
import { useStory } from '../../services/storyService';

export const MadlibizeStory: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { storyId } = useParams<{ storyId: string }>();
  const [searchParams] = useSearchParams();
  const groupId = searchParams.get('groupId');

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

  const [activeTab, setActiveTab] = useState(0);
  const [hasAnalyzed, setHasAnalyzed] = useState(false);

  // Load story
  const { data: story, isLoading: isLoadingStory } = useStory(storyId || null);

  // Load existing mad lib if we're editing
  const madlibId = searchParams.get('madlibId');
  const { data: existingMadLib, isLoading: isLoadingMadLib } = useMadLib(madlibId);

  useEffect(() => {
    // Reset store on mount
    return () => {
      reset();
    };
  }, [reset]);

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
    if (!storyId || !groupId) {
      toast({
        title: 'Missing information',
        description: 'Story ID and Group ID are required',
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
      await createMadLib.mutateAsync({
        storyId,
        groupId,
      });

      setActiveTab(2); // Move to editor tab

      toast({
        title: 'Mad lib created',
        description: 'Now you can edit and save the blanks',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error) {
      toast({
        title: 'Failed to create mad lib',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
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
                  <Box>
                    <Heading size="md" mb={3}>
                      AI-Powered Story Analysis
                    </Heading>
                    <Text color="gray.600" mb={6}>
                      Let our AI analyze your story and suggest the best positions for blanks.
                      We'll identify both traditional blanks (nouns, verbs, etc.) and relational
                      blanks (rhymes, homophones, synonyms, and antonyms).
                    </Text>

                    <Button
                      leftIcon={<FiZap />}
                      colorScheme="brand"
                      size="lg"
                      onClick={handleAnalyzeStory}
                      isLoading={isAnalyzing}
                      isDisabled={isAnalyzing}
                    >
                      {isAnalyzing ? 'Analyzing Story...' : 'Analyze Story with AI'}
                    </Button>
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
                      You can see how they'll look in the story below.
                    </Text>
                  </Box>

                  {/* Two-column layout */}
                  <HStack spacing={6} align="start">
                    {/* Left: Suggestion List */}
                    <Box flex={1}>
                      <BlankSuggestionList />
                    </Box>

                    {/* Right: Story Preview with Selected Blanks */}
                    <Box flex={1}>
                      <Heading size="sm" mb={3}>
                        Preview with Selected Blanks
                      </Heading>
                      <StoryWithBlanks
                        storyText={story.storyText}
                        blankSuggestions={selectedBlanks}
                        highlightSelected={true}
                        selectedPositions={selectedBlanks.map((b) => b.position)}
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

                  {/* Mad Lib Editor */}
                  {currentMadLib && (
                    <MadlibEditor
                      madlibId={currentMadLib.id}
                      onSaveSuccess={handleSaveSuccess}
                      onSubmitSuccess={handleSubmitMadLib}
                    />
                  )}

                  {/* Story Preview with Blanks */}
                  <Box pt={4}>
                    <Heading size="sm" mb={3}>
                      Mad Lib Preview
                    </Heading>
                    <StoryWithBlanks
                      storyText={story.storyText}
                      blanks={currentMadLib?.blanks}
                      blankSuggestions={selectedBlanks}
                    />
                  </Box>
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
