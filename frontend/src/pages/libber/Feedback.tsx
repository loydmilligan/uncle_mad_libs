/**
 * Feedback Inbox Page
 * Libbers view all feedback from Uncle Mat
 */
import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  VStack,
  HStack,
  Text,
  Button,
  ButtonGroup,
  Badge,
  Center,
  Spinner,
  useToast,
  useColorModeValue,
  Divider,
  Icon,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
} from '@chakra-ui/react';
import { FiMessageCircle, FiCheckCircle, FiInbox } from 'react-icons/fi';
import { FeedbackMessageComponent } from '../../components/story/FeedbackMessage';
import { feedbackService } from '../../services/feedbackService';
import { useReviewStore } from '../../store/reviewStore';
import { FeedbackMessage } from '../../../../shared/types';

type FilterType = 'all' | 'unread' | 'read';

export const FeedbackPage: React.FC = () => {
  const toast = useToast();
  const [filter, setFilter] = useState<FilterType>('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [offset, setOffset] = useState(0);
  const limit = 50;

  const feedbackList = useReviewStore((state) => state.feedbackList);
  const unreadCount = useReviewStore((state) => state.unreadCount);
  const setFeedbackList = useReviewStore((state) => state.setFeedbackList);
  const markFeedbackAsRead = useReviewStore((state) => state.markFeedbackAsRead);
  const markAllFeedbackAsRead = useReviewStore((state) => state.markAllFeedbackAsRead);

  const bgColor = useColorModeValue('gray.50', 'gray.900');
  const headerBg = useColorModeValue('white', 'gray.800');

  useEffect(() => {
    loadFeedback(true);
  }, [filter]);

  const loadFeedback = async (reset: boolean = false) => {
    try {
      if (reset) {
        setIsLoading(true);
        setOffset(0);
      } else {
        setIsLoadingMore(true);
      }

      const unreadOnly = filter === 'unread';
      const currentOffset = reset ? 0 : offset;

      const response = await feedbackService.getLibberFeedback(
        unreadOnly,
        limit,
        currentOffset
      );

      if (reset) {
        setFeedbackList(response.feedback, response.unread_count);
      } else {
        // Append to existing feedback
        setFeedbackList(
          [...feedbackList, ...response.feedback],
          response.unread_count
        );
      }

      setHasMore(response.feedback.length === limit);
      setOffset(currentOffset + response.feedback.length);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load feedback',
        status: 'error',
        duration: 5000,
      });
    } finally {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  };

  const handleMarkAsRead = async (feedbackId: string) => {
    try {
      await feedbackService.markAsRead(feedbackId);
      markFeedbackAsRead(feedbackId);
      toast({
        title: 'Marked as read',
        status: 'success',
        duration: 2000,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to mark as read',
        status: 'error',
        duration: 3000,
      });
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await feedbackService.markAllAsRead();
      markAllFeedbackAsRead();
      toast({
        title: 'All feedback marked as read',
        status: 'success',
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to mark all as read',
        status: 'error',
        duration: 3000,
      });
    }
  };

  const handleLoadMore = () => {
    loadFeedback(false);
  };

  const filteredFeedback = feedbackList.filter((f) => {
    if (filter === 'unread') return !f.is_read;
    if (filter === 'read') return f.is_read;
    return true;
  });

  if (isLoading) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading feedback...</Text>
        </VStack>
      </Center>
    );
  }

  return (
    <Box bg={bgColor} minH="100vh">
      <Container maxW="container.lg" py={8}>
        <VStack spacing={6} align="stretch">
          {/* Header */}
          <Box bg={headerBg} p={6} borderRadius="lg" shadow="sm">
            <VStack spacing={4} align="stretch">
              <HStack justify="space-between">
                <VStack align="start" spacing={2}>
                  <HStack spacing={3}>
                    <Icon as={FiMessageCircle} boxSize={8} color="brand.500" />
                    <Text fontSize="3xl" fontWeight="bold">
                      Feedback from Uncle Mat
                    </Text>
                  </HStack>
                  <Text fontSize="md" color="gray.600">
                    See what Uncle Mat thinks about your word submissions
                  </Text>
                </VStack>

                {unreadCount > 0 && (
                  <Badge colorScheme="blue" fontSize="lg" p={2} borderRadius="full">
                    {unreadCount} new
                  </Badge>
                )}
              </HStack>

              <Divider />

              {/* Filters */}
              <HStack justify="space-between">
                <ButtonGroup size="sm" isAttached variant="outline">
                  <Button
                    onClick={() => setFilter('all')}
                    colorScheme={filter === 'all' ? 'brand' : 'gray'}
                    variant={filter === 'all' ? 'solid' : 'outline'}
                  >
                    All Feedback
                  </Button>
                  <Button
                    onClick={() => setFilter('unread')}
                    colorScheme={filter === 'unread' ? 'blue' : 'gray'}
                    variant={filter === 'unread' ? 'solid' : 'outline'}
                  >
                    Unread {unreadCount > 0 && `(${unreadCount})`}
                  </Button>
                  <Button
                    onClick={() => setFilter('read')}
                    colorScheme={filter === 'read' ? 'gray' : 'gray'}
                    variant={filter === 'read' ? 'solid' : 'outline'}
                  >
                    Read
                  </Button>
                </ButtonGroup>

                {unreadCount > 0 && (
                  <Button
                    leftIcon={<FiCheckCircle />}
                    size="sm"
                    colorScheme="green"
                    variant="ghost"
                    onClick={handleMarkAllAsRead}
                  >
                    Mark All as Read
                  </Button>
                )}
              </HStack>
            </VStack>
          </Box>

          {/* Feedback List */}
          {filteredFeedback.length === 0 ? (
            <Center py={12}>
              <VStack spacing={4}>
                <Icon as={FiInbox} boxSize={16} color="gray.400" />
                <VStack spacing={2}>
                  <Text fontSize="xl" fontWeight="semibold" color="gray.600">
                    {filter === 'unread'
                      ? 'No unread feedback'
                      : filter === 'read'
                      ? 'No read feedback yet'
                      : 'No feedback yet'}
                  </Text>
                  <Text fontSize="md" color="gray.500" textAlign="center">
                    {filter === 'all' &&
                      "When Uncle Mat sends you feedback about your words, it'll appear here!"}
                    {filter === 'unread' && 'Check back later for new messages from Uncle Mat.'}
                    {filter === 'read' && 'Your read messages will appear here.'}
                  </Text>
                </VStack>
              </VStack>
            </Center>
          ) : (
            <VStack spacing={4} align="stretch">
              {filteredFeedback.map((feedback) => (
                <FeedbackMessageComponent
                  key={feedback.id}
                  feedback={feedback}
                  onMarkAsRead={handleMarkAsRead}
                  showDelete={false}
                />
              ))}

              {/* Load More */}
              {hasMore && !isLoadingMore && (
                <Center pt={4}>
                  <Button
                    onClick={handleLoadMore}
                    variant="outline"
                    colorScheme="brand"
                    size="lg"
                  >
                    Load More Feedback
                  </Button>
                </Center>
              )}

              {isLoadingMore && (
                <Center py={4}>
                  <Spinner size="md" color="brand.500" />
                </Center>
              )}
            </VStack>
          )}

          {/* Help Text */}
          {filteredFeedback.length > 0 && (
            <Alert status="info" borderRadius="md">
              <AlertIcon />
              <Box>
                <AlertTitle>About Feedback</AlertTitle>
                <AlertDescription>
                  Uncle Mat sends feedback to help you submit even better words! Read each
                  message carefully to improve your mad lib game.
                </AlertDescription>
              </Box>
            </Alert>
          )}
        </VStack>
      </Container>
    </Box>
  );
};

export default FeedbackPage;
