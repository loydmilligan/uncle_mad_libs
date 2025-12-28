/**
 * Feedback Form Component
 * Form for Uncle Mats to send feedback to Libbers
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Textarea,
  Button,
  Select,
  Icon,
  useColorModeValue,
  FormControl,
  FormLabel,
  FormHelperText,
  FormErrorMessage,
  Badge,
} from '@chakra-ui/react';
import { FiSend, FiX } from 'react-icons/fi';
import {
  EncouragementType,
  getEncouragementIcon,
  getEncouragementColor,
  getEncouragementLabel,
} from '../../../../shared/types';

export interface FeedbackFormProps {
  submissionId: string;
  libberName: string;
  word: string;
  onSubmit: (submissionId: string, type: EncouragementType, message: string) => Promise<void>;
  onCancel?: () => void;
  isLoading?: boolean;
}

/**
 * Form for sending feedback messages
 */
export const FeedbackForm: React.FC<FeedbackFormProps> = ({
  submissionId,
  libberName,
  word,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const [encouragementType, setEncouragementType] = useState<EncouragementType>(
    EncouragementType.PRAISE
  );
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const handleSubmit = async () => {
    // Validate
    if (!message.trim()) {
      setError('Please enter a message');
      return;
    }

    if (message.length > 1000) {
      setError('Message is too long (max 1000 characters)');
      return;
    }

    try {
      await onSubmit(submissionId, encouragementType, message.trim());
      // Reset form
      setMessage('');
      setEncouragementType(EncouragementType.PRAISE);
      setError('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send feedback');
    }
  };

  // Template messages for quick selection
  const templates = {
    [EncouragementType.PRAISE]: [
      `Great job on "${word}"! That's a perfect fit for the story.`,
      `I love your creativity with "${word}"!`,
      `Excellent word choice! Keep up the great work!`,
    ],
    [EncouragementType.SUGGESTION]: [
      `"${word}" is good! Next time, try thinking of words that rhyme or sound similar.`,
      `Nice try with "${word}"! Can you think of any other words like this one?`,
      `Your word "${word}" works well. Keep exploring new vocabulary!`,
    ],
    [EncouragementType.QUESTION]: [
      `I'm curious - why did you choose "${word}"?`,
      `Great word! Can you think of other words that mean the same thing as "${word}"?`,
      `Interesting choice! What made you think of "${word}"?`,
    ],
    [EncouragementType.GENERAL]: [
      `Thank you for participating, ${libberName}!`,
      `Keep up the wonderful creativity!`,
      `Looking forward to your next submission!`,
    ],
  };

  return (
    <Box
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      p={6}
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <VStack align="start" spacing={1}>
            <Text fontSize="lg" fontWeight="bold">
              Send Feedback to {libberName}
            </Text>
            <HStack spacing={2}>
              <Text fontSize="sm" color="gray.600">
                For word:
              </Text>
              <Badge colorScheme="brand" fontSize="sm">
                "{word}"
              </Badge>
            </HStack>
          </VStack>

          {onCancel && (
            <Button
              size="sm"
              variant="ghost"
              leftIcon={<FiX />}
              onClick={onCancel}
            >
              Cancel
            </Button>
          )}
        </HStack>

        {/* Type Selection */}
        <FormControl>
          <FormLabel>Feedback Type</FormLabel>
          <Select
            value={encouragementType}
            onChange={(e) => setEncouragementType(e.target.value as EncouragementType)}
          >
            {Object.values(EncouragementType).map((type) => (
              <option key={type} value={type}>
                {getEncouragementIcon(type)} {getEncouragementLabel(type)}
              </option>
            ))}
          </Select>
          <FormHelperText>Choose the type of feedback you want to send</FormHelperText>
        </FormControl>

        {/* Quick Templates */}
        <FormControl>
          <FormLabel>Quick Templates (optional)</FormLabel>
          <VStack spacing={2} align="stretch">
            {templates[encouragementType].map((template, index) => (
              <Button
                key={index}
                size="sm"
                variant="outline"
                onClick={() => setMessage(template)}
                textAlign="left"
                height="auto"
                py={2}
                px={3}
                whiteSpace="normal"
              >
                {template}
              </Button>
            ))}
          </VStack>
        </FormControl>

        {/* Message Input */}
        <FormControl isInvalid={!!error}>
          <FormLabel>Your Message</FormLabel>
          <Textarea
            value={message}
            onChange={(e) => {
              setMessage(e.target.value);
              setError('');
            }}
            placeholder={`Write a personalized message to ${libberName}...`}
            rows={5}
            maxLength={1000}
          />
          <HStack justify="space-between" mt={1}>
            <FormHelperText>
              {error ? (
                <FormErrorMessage mt={0}>{error}</FormErrorMessage>
              ) : (
                `Be encouraging and specific about "${word}"`
              )}
            </FormHelperText>
            <Text fontSize="xs" color="gray.500">
              {message.length}/1000
            </Text>
          </HStack>
        </FormControl>

        {/* Submit Button */}
        <Button
          leftIcon={<FiSend />}
          colorScheme="brand"
          onClick={handleSubmit}
          isLoading={isLoading}
          isDisabled={!message.trim()}
          size="lg"
        >
          Send Feedback
        </Button>
      </VStack>
    </Box>
  );
};

export default FeedbackForm;
