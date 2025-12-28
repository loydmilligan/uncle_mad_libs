/**
 * View StoryBook Page (Libber)
 * Page for Libbers to view published storybooks with their contributions highlighted
 */
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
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
  Text,
  Alert,
  AlertIcon,
  AlertDescription,
  Spinner,
  Box,
} from '@chakra-ui/react';
import { FiArrowLeft, FiStar } from 'react-icons/fi';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { StoryBookViewer, ContributionMarker } from '../../components/story/StoryBookViewer';
import { ContributionList } from '../../components/story/ContributionHighlight';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

export const ViewStoryBook: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { storybookId } = useParams<{ storybookId: string }>();

  const [activeTab, setActiveTab] = useState(0);
  const [contributionMarkers, setContributionMarkers] = useState<ContributionMarker[]>([]);

  // Fetch storybook data
  const {
    data: storybook,
    isLoading: isLoadingStorybook,
    error: storybookError,
  } = useQuery({
    queryKey: ['storybook', storybookId],
    queryFn: async () => {
      const response = await axios.get(`/api/v1/storybooks/${storybookId}`, {
        params: { include_assets: true },
      });
      return response.data;
    },
    enabled: !!storybookId,
  });

  // Fetch Libber's contributions
  const {
    data: contributionsData,
    isLoading: isLoadingContributions,
  } = useQuery({
    queryKey: ['contributions', storybookId],
    queryFn: async () => {
      const user = JSON.parse(localStorage.getItem('user') || '{}');
      const response = await axios.get(
        `/api/v1/storybooks/${storybookId}/contributions/${user.id}`
      );
      return response.data;
    },
    enabled: !!storybookId,
  });

  // Convert contributions to markers with timestamps
  useEffect(() => {
    if (contributionsData?.contributions) {
      const markers: ContributionMarker[] = contributionsData.contributions.map(
        (contrib: any) => ({
          timestamp: contrib.timestamp || 0,
          word: contrib.submitted_word,
          blankPosition: contrib.blank_position,
          isSelected: contrib.is_selected || false,
        })
      );
      setContributionMarkers(markers);
    }
  }, [contributionsData]);

  // Handle contribution reached during playback
  const handleContributionReached = (contribution: ContributionMarker) => {
    toast({
      title: 'Your contribution!',
      description: `Your word "${contribution.word}" is playing now!`,
      status: 'success',
      duration: 3000,
      position: 'top',
    });
  };

  if (isLoadingStorybook || isLoadingContributions) {
    return (
      <AppLayout>
        <Container maxW="container.xl" py={8}>
          <VStack spacing={4}>
            <Spinner size="xl" color="blue.500" />
            <Text>Loading storybook...</Text>
          </VStack>
        </Container>
      </AppLayout>
    );
  }

  if (storybookError || !storybook) {
    return (
      <AppLayout>
        <Container maxW="container.xl" py={8}>
          <Alert status="error">
            <AlertIcon />
            <AlertDescription>
              {storybookError ? 'Failed to load storybook' : 'Storybook not found'}
            </AlertDescription>
          </Alert>
          <Button mt={4} leftIcon={<FiArrowLeft />} onClick={() => navigate('/libber/storybooks')}>
            Back to Library
          </Button>
        </Container>
      </AppLayout>
    );
  }

  const selectedContributions = contributionsData?.selected_contributions || 0;
  const totalContributions = contributionsData?.total_contributions || 0;

  return (
    <AppLayout>
      <Container maxW="container.xl" py={4}>
        <VStack spacing={6} align="stretch">
          {/* Page Header */}
          <PageHeader
            title={storybook.title || 'Story Book'}
            subtitle={storybook.description || 'Watch this amazing story!'}
            action={
              <HStack spacing={2}>
                <Button
                  leftIcon={<FiArrowLeft />}
                  variant="ghost"
                  onClick={() => navigate('/libber/storybooks')}
                >
                  Back to Library
                </Button>
              </HStack>
            }
          />

          {/* Contribution Summary */}
          {totalContributions > 0 && (
            <Alert status="success" variant="left-accent">
              <AlertIcon as={FiStar} />
              <VStack align="start" spacing={0}>
                <Text fontWeight="bold">
                  You have {selectedContributions} words in this story!
                </Text>
                <Text fontSize="sm">
                  Watch for the golden star highlights when your words appear
                </Text>
              </VStack>
            </Alert>
          )}

          {/* Content Tabs */}
          <Tabs index={activeTab} onChange={setActiveTab} colorScheme="blue">
            <TabList>
              <Tab>Watch Story</Tab>
              {totalContributions > 0 && <Tab>My Contributions</Tab>}
            </TabList>

            <TabPanels>
              {/* Storybook Viewer Tab */}
              <TabPanel px={0}>
                <StoryBookViewer
                  storybook={storybook}
                  contributions={contributionMarkers}
                  highlightContributions={true}
                  autoPlay={false}
                  onContributionReached={handleContributionReached}
                />

                {/* Helpful Tips */}
                {totalContributions > 0 && (
                  <Box mt={4}>
                    <Alert status="info" fontSize="sm">
                      <AlertIcon />
                      <VStack align="start" spacing={1}>
                        <Text fontWeight="bold">Tips for watching:</Text>
                        <Text>
                          • Look for the golden star markers on the timeline to jump to your words
                        </Text>
                        <Text>• A big golden highlight will appear when your word is spoken!</Text>
                        <Text>
                          • Switch to the "My Contributions" tab to see all your words
                        </Text>
                      </VStack>
                    </Alert>
                  </Box>
                )}
              </TabPanel>

              {/* Contributions Tab */}
              {totalContributions > 0 && (
                <TabPanel>
                  <VStack align="stretch" spacing={4}>
                    <Box>
                      <Text fontSize="lg" fontWeight="bold" mb={2}>
                        Your Amazing Contributions
                      </Text>
                      <Text color="gray.600">
                        You helped create this story with your wonderful words! The ones with a star
                        were chosen for the final version.
                      </Text>
                    </Box>

                    <ContributionList
                      contributions={
                        contributionsData?.contributions.map((c: any) => ({
                          id: c.submission_id || c.id,
                          blankPosition: c.blank_position,
                          blankType: c.blank_type || 'word',
                          submittedWord: c.submitted_word,
                          isSelected: c.is_selected || false,
                          timestamp: c.created_at,
                        })) || []
                      }
                      layout="grid"
                      detailed={true}
                    />
                  </VStack>
                </TabPanel>
              )}
            </TabPanels>
          </Tabs>
        </VStack>
      </Container>
    </AppLayout>
  );
};
