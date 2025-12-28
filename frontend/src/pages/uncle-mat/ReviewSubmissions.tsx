/**
 * Review Submissions Page
 * Uncle Mat reviews all Libber submissions and selects final words
 */
import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  VStack,
  HStack,
  Text,
  Button,
  Select,
  Icon,
  useToast,
  useColorModeValue,
  Progress,
  Badge,
  SimpleGrid,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalCloseButton,
  useDisclosure,
  Center,
  Spinner,
} from '@chakra-ui/react';
import { FiArrowLeft, FiCheck, FiZap, FiMessageCircle } from 'react-icons/fi';
import { SubmissionReview } from '../../components/story/SubmissionReview';
import { SubmissionComparison } from '../../components/story/SubmissionComparison';
import { FeedbackForm } from '../../components/story/FeedbackForm';
import { submissionService } from '../../services/submissionService';
import { feedbackService } from '../../services/feedbackService';
import { useReviewStore } from '../../store/reviewStore';
import { EncouragementType } from '../../../../shared/types';

export const ReviewSubmissionsPage: React.FC = () => {
  const { madlibId } = useParams<{ madlibId: string }>();
  const navigate = useNavigate();
  const toast = useToast();

  const {
    isOpen: isFeedbackOpen,
    onOpen: onFeedbackOpen,
    onClose: onFeedbackClose,
  } = useDisclosure();

  const {
    isOpen: isCompareOpen,
    onOpen: onCompareOpen,
    onClose: onCompareClose,
  } = useDisclosure();

  const currentMadLib = useReviewStore((state) => state.currentMadLib);
  const selectedSubmissions = useReviewStore((state) => state.selectedSubmissions);
  const statistics = useReviewStore((state) => state.statistics);
  const setCurrentMadLib = useReviewStore((state) => state.setCurrentMadLib);
  const setStatistics = useReviewStore((state) => state.setStatistics);
  const toggleSubmissionSelection = useReviewStore(
    (state) => state.toggleSubmissionSelection
  );
  const clearSubmissionSelection = useReviewStore(
    (state) => state.clearSubmissionSelection
  );

  const [selectedBlankIndex, setSelectedBlankIndex] = useState(0);
  const [feedbackSubmissionId, setFeedbackSubmissionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const bgColor = useColorModeValue('gray.50', 'gray.900');

  useEffect(() => {
    if (madlibId) {
      loadSubmissions();
      loadStatistics();
    }
  }, [madlibId]);

  const loadSubmissions = async () => {
    try {
      setIsLoading(true);
      const data = await submissionService.getMadLibSubmissions(madlibId!);
      setCurrentMadLib(data);
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to load submissions',
        status: 'error',
        duration: 5000,
      });
    } finally {
      setIsLoading(false);
    }
  };

  const loadStatistics = async () => {
    try {
      const stats = await submissionService.getStatistics(madlibId!);
      setStatistics(stats);
    } catch (error) {
      console.error('Failed to load statistics:', error);
    }
  };

  const handleSelectFinal = async (submissionId: string) => {
    try {
      const blank = currentMadLib?.blanks[selectedBlankIndex];
      if (!blank) return;

      await submissionService.selectFinalWord(blank.blank_id, submissionId);
      toast({
        title: 'Final Word Selected',
        status: 'success',
        duration: 3000,
      });
      await loadSubmissions();
      await loadStatistics();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to select final word',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleCombine = async (submissionIds: string[]) => {
    try {
      const blank = currentMadLib?.blanks[selectedBlankIndex];
      if (!blank) return;

      const result = await submissionService.combineSubmissions(
        blank.blank_id,
        submissionIds
      );
      toast({
        title: 'Submissions Combined!',
        description: `Created: "${result.combined_word}"`,
        status: 'success',
        duration: 5000,
      });
      clearSubmissionSelection();
      onCompareClose();
      await loadSubmissions();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to combine submissions',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleSendFeedback = async (
    submissionId: string,
    type: EncouragementType,
    message: string
  ) => {
    try {
      await feedbackService.sendFeedback(submissionId, {
        submission_id: submissionId,
        encouragement_type: type,
        message,
      });
      toast({
        title: 'Feedback Sent!',
        status: 'success',
        duration: 3000,
      });
      onFeedbackClose();
      setFeedbackSubmissionId(null);
    } catch (error) {
      throw error;
    }
  };

  if (isLoading) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" />
          <Text>Loading submissions...</Text>
        </VStack>
      </Center>
    );
  }

  if (!currentMadLib || currentMadLib.blanks.length === 0) {
    return (
      <Container maxW="container.md" py={8}>
        <VStack spacing={6}>
          <Text fontSize="xl">No submissions yet</Text>
          <Button leftIcon={<FiArrowLeft />} onClick={() => navigate('/uncle-mat/madlibs')}>
            Back to Mad Libs
          </Button>
        </VStack>
      </Container>
    );
  }

  const currentBlank = currentMadLib.blanks[selectedBlankIndex];
  const selectedSubmissionsList = currentBlank.submissions.filter((s) =>
    selectedSubmissions.has(s.id)
  );

  return (
    <Box bg={bgColor} minH="100vh">
      <Container maxW="container.xl" py={8}>
        <VStack spacing={6} align="stretch">
          {/* Header */}
          <HStack justify="space-between">
            <VStack align="start" spacing={2}>
              <Text fontSize="3xl" fontWeight="bold">
                Review Submissions
              </Text>
              {statistics && (
                <HStack spacing={4}>
                  <Badge colorScheme="brand" fontSize="md">
                    {statistics.total_submissions} submissions
                  </Badge>
                  <Badge colorScheme="green" fontSize="md">
                    {statistics.blanks_with_selections}/{statistics.total_blanks} completed
                  </Badge>
                </HStack>
              )}
            </VStack>

            <Button leftIcon={<FiArrowLeft />} onClick={() => navigate(-1)}>
              Back
            </Button>
          </HStack>

          {/* Progress */}
          {statistics && (
            <Box>
              <HStack justify="space-between" mb={2}>
                <Text fontSize="sm">Completion Progress</Text>
                <Text fontSize="sm" fontWeight="bold">
                  {Math.round(statistics.completion_percentage)}%
                </Text>
              </HStack>
              <Progress
                value={statistics.completion_percentage}
                colorScheme="green"
                borderRadius="full"
                size="lg"
              />
            </Box>
          )}

          {/* Blank Selector */}
          <Select
            value={selectedBlankIndex}
            onChange={(e) => {
              setSelectedBlankIndex(Number(e.target.value));
              clearSubmissionSelection();
            }}
          >
            {currentMadLib.blanks.map((blank, index) => (
              <option key={blank.blank_id} value={index}>
                Blank #{blank.position} - {blank.blank_type} ({blank.submission_count}{' '}
                submissions) {blank.has_final_selection && '✓'}
              </option>
            ))}
          </Select>

          {/* Actions */}
          {selectedSubmissionsList.length > 0 && (
            <HStack spacing={3}>
              <Button
                leftIcon={<FiZap />}
                colorScheme="brand"
                onClick={onCompareOpen}
                isDisabled={selectedSubmissionsList.length < 2 || selectedSubmissionsList.length > 4}
              >
                Compare & Combine ({selectedSubmissionsList.length})
              </Button>
              <Button variant="outline" onClick={clearSubmissionSelection}>
                Clear Selection
              </Button>
            </HStack>
          )}

          {/* Submissions Grid */}
          <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
            {currentBlank.submissions.map((submission) => (
              <SubmissionReview
                key={submission.id}
                submission={submission as any}
                isSelected={selectedSubmissions.has(submission.id)}
                isFinalSelection={submission.is_final_selection}
                onSelect={toggleSubmissionSelection}
                onSelectFinal={handleSelectFinal}
                onSendFeedback={(id) => {
                  setFeedbackSubmissionId(id);
                  onFeedbackOpen();
                }}
              />
            ))}
          </SimpleGrid>

          {/* Compare Modal */}
          <Modal isOpen={isCompareOpen} onClose={onCompareClose} size="6xl">
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Compare Submissions</ModalHeader>
              <ModalCloseButton />
              <ModalBody pb={6}>
                <SubmissionComparison
                  submissions={selectedSubmissionsList as any}
                  onCombine={handleCombine}
                />
              </ModalBody>
            </ModalContent>
          </Modal>

          {/* Feedback Modal */}
          <Modal isOpen={isFeedbackOpen} onClose={onFeedbackClose} size="xl">
            <ModalOverlay />
            <ModalContent>
              <ModalHeader>Send Feedback</ModalHeader>
              <ModalCloseButton />
              <ModalBody pb={6}>
                {feedbackSubmissionId && (
                  <FeedbackForm
                    submissionId={feedbackSubmissionId}
                    libberName={
                      currentBlank.submissions.find((s) => s.id === feedbackSubmissionId)
                        ?.libber_name || ''
                    }
                    word={
                      currentBlank.submissions.find((s) => s.id === feedbackSubmissionId)
                        ?.word || ''
                    }
                    onSubmit={handleSendFeedback}
                    onCancel={onFeedbackClose}
                  />
                )}
              </ModalBody>
            </ModalContent>
          </Modal>
        </VStack>
      </Container>
    </Box>
  );
};

export default ReviewSubmissionsPage;
