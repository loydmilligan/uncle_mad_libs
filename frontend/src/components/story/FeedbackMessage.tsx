/**
 * Feedback Message Component
 * Displays a feedback message from Uncle Mat
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Avatar,
  Icon,
  IconButton,
  useColorModeValue,
  Tooltip,
} from '@chakra-ui/react';
import { FiCheck, FiTrash2 } from 'react-icons/fi';
import {
  FeedbackMessage as FeedbackMessageType,
  getEncouragementIcon,
  getEncouragementColor,
  getEncouragementLabel,
  formatFeedbackDate,
} from '../../../../shared/types';

export interface FeedbackMessageProps {
  feedback: FeedbackMessageType;
  onMarkAsRead?: (feedbackId: string) => void;
  onDelete?: (feedbackId: string) => void;
  showDelete?: boolean;
  compact?: boolean;
}

/**
 * Individual feedback message display
 */
export const FeedbackMessageComponent: React.FC<FeedbackMessageProps> = ({
  feedback,
  onMarkAsRead,
  onDelete,
  showDelete = false,
  compact = false,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const unreadBg = useColorModeValue('blue.50', 'blue.900');
  const unreadBorder = useColorModeValue('blue.200', 'blue.600');

  const isUnread = !feedback.is_read;
  const typeColor = getEncouragementColor(feedback.encouragement_type);

  return (
    <Box
      bg={isUnread ? unreadBg : bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={isUnread ? unreadBorder : borderColor}
      p={compact ? 3 : 4}
      position="relative"
      _hover={{
        boxShadow: 'md',
      }}
    >
      <VStack spacing={compact ? 2 : 3} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={3}>
            {feedback.uncle_mat && (
              <>
                <Avatar
                  size={compact ? 'sm' : 'md'}
                  name={feedback.uncle_mat.display_name}
                  src={feedback.uncle_mat.avatar_url || undefined}
                />
                <VStack align="start" spacing={0}>
                  <Text fontWeight="semibold" fontSize={compact ? 'sm' : 'md'}>
                    {feedback.uncle_mat.display_name}
                  </Text>
                  <Text fontSize="xs" color="gray.500">
                    {formatFeedbackDate(feedback.created_at)}
                  </Text>
                </VStack>
              </>
            )}
          </HStack>

          <HStack spacing={2}>
            <Badge colorScheme={typeColor} fontSize="xs">
              {getEncouragementIcon(feedback.encouragement_type)}{' '}
              {getEncouragementLabel(feedback.encouragement_type)}
            </Badge>

            {isUnread && (
              <Badge colorScheme="blue" fontSize="xs">
                New
              </Badge>
            )}
          </HStack>
        </HStack>

        {/* Message */}
        <Box
          bg={useColorModeValue('gray.50', 'gray.700')}
          p={compact ? 3 : 4}
          borderRadius="md"
        >
          <Text fontSize={compact ? 'sm' : 'md'}>{feedback.message}</Text>
        </Box>

        {/* Submission Info */}
        {feedback.submission && (
          <HStack
            spacing={2}
            fontSize="xs"
            color="gray.600"
            p={2}
            bg={useColorModeValue('gray.100', 'gray.700')}
            borderRadius="md"
          >
            <Text>About your word:</Text>
            <Badge colorScheme="purple">{feedback.submission.word}</Badge>
            {feedback.submission.blank_type && (
              <Badge colorScheme="gray" fontSize="xs">
                {feedback.submission.blank_type}
              </Badge>
            )}
          </HStack>
        )}

        {/* Actions */}
        {(onMarkAsRead || showDelete) && (
          <HStack spacing={2} justify="flex-end">
            {isUnread && onMarkAsRead && (
              <Tooltip label="Mark as read">
                <IconButton
                  aria-label="Mark as read"
                  icon={<FiCheck />}
                  size="sm"
                  colorScheme="green"
                  variant="ghost"
                  onClick={() => onMarkAsRead(feedback.id)}
                />
              </Tooltip>
            )}

            {showDelete && onDelete && (
              <Tooltip label="Delete feedback">
                <IconButton
                  aria-label="Delete feedback"
                  icon={<FiTrash2 />}
                  size="sm"
                  colorScheme="red"
                  variant="ghost"
                  onClick={() => onDelete(feedback.id)}
                />
              </Tooltip>
            )}
          </HStack>
        )}

        {/* Read Receipt */}
        {!isUnread && feedback.read_at && (
          <Text fontSize="xs" color="gray.500" textAlign="right">
            Read {formatFeedbackDate(feedback.read_at)}
          </Text>
        )}
      </VStack>

      {/* Unread Indicator */}
      {isUnread && (
        <Box
          position="absolute"
          top={2}
          left={-1}
          w={2}
          h={2}
          bg="blue.500"
          borderRadius="full"
        />
      )}
    </Box>
  );
};

export default FeedbackMessageComponent;
