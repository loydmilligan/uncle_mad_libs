/**
 * Review Submissions Page
 * Uncle Mat reviews Libber word submissions and performance
 */
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Box,
  VStack,
  HStack,
  Text,
  Heading,
  Button,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Badge,
  useToast,
  Spinner,
  Center,
  Select,
} from '@chakra-ui/react';
import { FiUser, FiTrendingUp } from 'react-icons/fi';
import { LibberPerformance } from '../../components/learning/LibberPerformance';

interface LibberOption {
  id: string;
  displayName: string;
}

interface ActivityData {
  id: string;
  sessionId: string;
  activityType: string;
  blankType: string;
  completionStatus: string;
  performanceData: any;
  startedAt: string;
  completedAt?: string;
}

/**
 * Review submissions and performance page for Uncle Mat
 */
export const ReviewSubmissions: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const [libbers, setLibbers] = useState<LibberOption[]>([]);
  const [selectedLibberId, setSelectedLibberId] = useState<string>('');
  const [activities, setActivities] = useState<ActivityData[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  // Load Libbers list on mount
  useEffect(() => {
    loadLibbers();
  }, []);

  // Load activities when Libber selected
  useEffect(() => {
    if (selectedLibberId) {
      loadLibberActivities();
    }
  }, [selectedLibberId]);

  /**
   * Load list of Libbers (simplified - would come from API)
   */
  const loadLibbers = async () => {
    // TODO: Replace with actual API call
    // For now, using mock data
    setLibbers([
      { id: '1', displayName: 'Sample Libber' },
    ]);
  };

  /**
   * Load activities for selected Libber
   */
  const loadLibberActivities = async () => {
    if (!selectedLibberId) return;

    setIsLoading(true);

    try {
      // TODO: Replace with actual API call to GET /api/v1/libbers/{id}/activities
      // const response = await fetch(`/api/v1/libbers/${selectedLibberId}/activities`);
      // const data = await response.json();
      // setActivities(data.items);

      // Mock data for now
      setActivities([]);
    } catch (error) {
      toast({
        title: 'Error Loading Activities',
        description: error instanceof Error ? error.message : 'Failed to load activities',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Box p={6} maxW="1400px" mx="auto">
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <Heading size="xl">Review Libber Performance</Heading>
          <Badge colorScheme="purple" fontSize="md" px={3} py={1}>
            Uncle Mat View
          </Badge>
        </HStack>

        {/* Libber Selection */}
        <Box
          p={4}
          bg="white"
          borderRadius="md"
          border="1px solid"
          borderColor="gray.200"
        >
          <HStack spacing={4}>
            <FiUser size={20} />
            <Text fontWeight="semibold">Select Libber:</Text>
            <Select
              value={selectedLibberId}
              onChange={(e) => setSelectedLibberId(e.target.value)}
              placeholder="Choose a Libber to review"
              maxW="300px"
            >
              {libbers.map((libber) => (
                <option key={libber.id} value={libber.id}>
                  {libber.displayName}
                </option>
              ))}
            </Select>
          </HStack>
        </Box>

        {/* Content */}
        {selectedLibberId ? (
          <Tabs colorScheme="brand">
            <TabList>
              <Tab>
                <HStack spacing={2}>
                  <FiTrendingUp />
                  <Text>Performance Analytics</Text>
                </HStack>
              </Tab>
              <Tab>Submissions</Tab>
              <Tab>Activity History</Tab>
            </TabList>

            <TabPanels>
              {/* Performance Tab */}
              <TabPanel>
                {isLoading ? (
                  <Center minH="400px">
                    <VStack spacing={4}>
                      <Spinner size="xl" color="brand.500" />
                      <Text>Loading performance data...</Text>
                    </VStack>
                  </Center>
                ) : (
                  <LibberPerformance
                    activities={activities}
                    showDetails={true}
                  />
                )}
              </TabPanel>

              {/* Submissions Tab */}
              <TabPanel>
                <Box
                  p={8}
                  bg="white"
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="gray.200"
                  textAlign="center"
                >
                  <Text fontSize="lg" color="gray.600">
                    Submission review interface coming soon
                  </Text>
                  <Text fontSize="sm" color="gray.500" mt={2}>
                    This will show word submissions pending approval
                  </Text>
                </Box>
              </TabPanel>

              {/* Activity History Tab */}
              <TabPanel>
                <Box
                  p={8}
                  bg="white"
                  borderRadius="lg"
                  border="1px solid"
                  borderColor="gray.200"
                >
                  {activities.length > 0 ? (
                    <VStack spacing={3} align="stretch">
                      <Text fontWeight="semibold" mb={2}>
                        Recent Activities ({activities.length})
                      </Text>
                      {activities.map((activity) => (
                        <Box
                          key={activity.id}
                          p={4}
                          bg="gray.50"
                          borderRadius="md"
                          border="1px solid"
                          borderColor="gray.200"
                        >
                          <HStack justify="space-between">
                            <VStack align="start" spacing={1}>
                              <Text fontSize="sm" fontWeight="medium">
                                {activity.activityType} - {activity.blankType}
                              </Text>
                              <Text fontSize="xs" color="gray.600">
                                {new Date(activity.startedAt).toLocaleString()}
                              </Text>
                            </VStack>
                            <Badge
                              colorScheme={
                                activity.completionStatus === 'completed'
                                  ? 'green'
                                  : 'gray'
                              }
                            >
                              {activity.completionStatus}
                            </Badge>
                          </HStack>
                        </Box>
                      ))}
                    </VStack>
                  ) : (
                    <Center minH="200px">
                      <Text color="gray.600">No activity history available</Text>
                    </Center>
                  )}
                </Box>
              </TabPanel>
            </TabPanels>
          </Tabs>
        ) : (
          <Box
            p={12}
            bg="white"
            borderRadius="lg"
            border="1px solid"
            borderColor="gray.200"
            textAlign="center"
          >
            <Text fontSize="lg" color="gray.600" mb={4}>
              Select a Libber to view their performance and submissions
            </Text>
            <Text fontSize="sm" color="gray.500">
              Use the dropdown above to choose a Libber
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default ReviewSubmissions;
