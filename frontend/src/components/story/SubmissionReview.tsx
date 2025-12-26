/**
 * Submission Review Component
 * Displays a word submission with video for Uncle Mat review
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Button,
  Checkbox,
  Icon,
  IconButton,
  useColorModeValue,
  Tooltip,
  Avatar,
  Collapse,
  useDisclosure,
} from '@chakra-ui/react';
import {
  FiPlay,
  FiCheck,
  FiClock,
  FiMessageCircle,
  FiChevronDown,
  FiChevronUp,
  FiMic,
  FiType,
} from 'react-icons/fi';
import { SubmissionDetail, VideoInfo } from '../../../../shared/types';
import { VideoPlayer } from './VideoPlayer';

export interface SubmissionReviewProps {
  submission: SubmissionDetail;
  isSelected: boolean;
  isFinalSelection: boolean;
  onSelect?: (submissionId: string) => void;
  onSelectFinal?: (submissionId: string) => void;
  onSendFeedback?: (submissionId: string) => void;
  showCheckbox?: boolean;
  showFinalButton?: boolean;
}

/**
 * Individual submission card for review
 */
export const SubmissionReview: React.FC<SubmissionReviewProps> = ({
  submission,
  isSelected,
  isFinalSelection,
  onSelect,
  onSelectFinal,
  onSendFeedback,
  showCheckbox = true,
  showFinalButton = true,
}) => {
  const { isOpen, onToggle } = useDisclosure();
  const [isPlayingVideo, setIsPlayingVideo] = useState(false);

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const selectedBg = useColorModeValue('blue.50', 'blue.900');
  const selectedBorder = useColorModeValue('blue.500', 'blue.400');
  const finalBg = useColorModeValue('green.50', 'green.900');
  const finalBorder = useColorModeValue('green.500', 'green.400');

  const hasVideo = submission.video && submission.video.status === 'completed';
  const isVideoProcessing =
    submission.video && submission.video.status === 'processing';

  const getBackgroundColor = () => {
    if (isFinalSelection) return finalBg;
    if (isSelected) return selectedBg;
    return bgColor;
  };

  const getBorderColor = () => {
    if (isFinalSelection) return finalBorder;
    if (isSelected) return selectedBorder;
    return borderColor;
  };

  return (
    <Box
      bg={getBackgroundColor()}
      borderRadius="lg"
      border="2px solid"
      borderColor={getBorderColor()}
      p={4}
      transition="all 0.2s"
      _hover={{
        boxShadow: 'md',
        transform: 'translateY(-2px)',
      }}
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={3}>
            {showCheckbox && onSelect && (
              <Checkbox
                isChecked={isSelected}
                onChange={() => onSelect(submission.id)}
                colorScheme="brand"
                size="lg"
              />
            )}

            <Avatar
              size="sm"
              name={submission.libber.display_name}
              src={undefined}
            />

            <VStack align="start" spacing={0}>
              <Text fontWeight="semibold">{submission.libber.display_name}</Text>
              {submission.libber.age && (
                <Text fontSize="xs" color="gray.500">
                  Age {submission.libber.age}
                </Text>
              )}
            </VStack>
          </HStack>

          <HStack spacing={2}>
            {isFinalSelection && (
              <Badge colorScheme="green" fontSize="sm" px={2} py={1}>
                <HStack spacing={1}>
                  <Icon as={FiCheck} />
                  <Text>Final Selection</Text>
                </HStack>
              </Badge>
            )}

            <Badge
              colorScheme={
                submission.input_method === 'voice' ? 'purple' : 'blue'
              }
              fontSize="xs"
            >
              <HStack spacing={1}>
                <Icon
                  as={submission.input_method === 'voice' ? FiMic : FiType}
                />
                <Text>{submission.input_method}</Text>
              </HStack>
            </Badge>
          </HStack>
        </HStack>

        {/* Word Display */}
        <Box
          bg={useColorModeValue('gray.50', 'gray.700')}
          p={4}
          borderRadius="md"
          textAlign="center"
        >
          <Text fontSize="3xl" fontWeight="bold" color="brand.500">
            "{submission.word}"
          </Text>
        </Box>

        {/* Video Section */}
        {hasVideo && (
          <Box>
            <Button
              size="sm"
              leftIcon={<FiPlay />}
              onClick={() => setIsPlayingVideo(!isPlayingVideo)}
              mb={2}
              w="full"
            >
              {isPlayingVideo ? 'Hide Video' : 'Watch Video'}
            </Button>

            <Collapse in={isPlayingVideo}>
              <Box mt={2}>
                <VideoPlayer
                  videoUrl={submission.video!.cdn_url!}
                  title={`${submission.libber.display_name}'s word: ${submission.word}`}
                  autoPlay={false}
                  loop={true}
                />
              </Box>
            </Collapse>
          </Box>
        )}

        {isVideoProcessing && (
          <HStack spacing={2} color="blue.500">
            <Icon as={FiClock} />
            <Text fontSize="sm">Video processing... {submission.video!.progress}%</Text>
          </HStack>
        )}

        {/* Details Toggle */}
        <Button
          size="sm"
          variant="ghost"
          onClick={onToggle}
          rightIcon={<Icon as={isOpen ? FiChevronUp : FiChevronDown} />}
        >
          {isOpen ? 'Hide Details' : 'Show Details'}
        </Button>

        <Collapse in={isOpen}>
          <VStack spacing={3} align="stretch" pt={2}>
            {/* Session Info */}
            {submission.session && (
              <Box
                p={3}
                bg={useColorModeValue('gray.50', 'gray.700')}
                borderRadius="md"
              >
                <Text fontSize="sm" fontWeight="semibold" mb={2}>
                  Session Info
                </Text>
                {submission.session.performance_score !== null && (
                  <Text fontSize="xs" color={textColor}>
                    Performance: {Math.round(submission.session.performance_score * 100)}%
                  </Text>
                )}
                {submission.session.completed_at && (
                  <Text fontSize="xs" color={textColor}>
                    Completed: {new Date(submission.session.completed_at).toLocaleDateString()}
                  </Text>
                )}
              </Box>
            )}

            {/* Voice Confidence */}
            {submission.input_method === 'voice' &&
              submission.transcription_confidence !== null && (
                <HStack spacing={2}>
                  <Text fontSize="xs" color={textColor}>
                    Voice Confidence:
                  </Text>
                  <Text fontSize="xs" fontWeight="semibold">
                    {Math.round(submission.transcription_confidence * 100)}%
                  </Text>
                </HStack>
              )}

            {/* Submitted At */}
            {submission.submitted_at && (
              <Text fontSize="xs" color={textColor}>
                Submitted: {new Date(submission.submitted_at).toLocaleString()}
              </Text>
            )}
          </VStack>
        </Collapse>

        {/* Actions */}
        <HStack spacing={2}>
          {showFinalButton && onSelectFinal && !isFinalSelection && (
            <Button
              size="sm"
              colorScheme="green"
              leftIcon={<FiCheck />}
              onClick={() => onSelectFinal(submission.id)}
              flex={1}
            >
              Select as Final
            </Button>
          )}

          {onSendFeedback && (
            <Tooltip label="Send feedback to Libber">
              <IconButton
                aria-label="Send feedback"
                icon={<FiMessageCircle />}
                size="sm"
                colorScheme="brand"
                variant="outline"
                onClick={() => onSendFeedback(submission.id)}
              />
            </Tooltip>
          )}
        </HStack>
      </VStack>
    </Box>
  );
};

const textColor = 'gray.600';

export default SubmissionReview;
