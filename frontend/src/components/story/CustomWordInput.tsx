/**
 * Custom Word Input Component
 * Allows Uncle Mat to create custom words with preview
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Input,
  Button,
  FormControl,
  FormLabel,
  FormHelperText,
  FormErrorMessage,
  useColorModeValue,
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  Icon,
  Badge,
  Divider,
} from '@chakra-ui/react';
import { FiPlus, FiCheck, FiX } from 'react-icons/fi';

export interface CustomWordInputProps {
  blankId: string;
  blankType: string;
  context?: string;
  currentWord?: string;
  onSubmit: (word: string) => Promise<void>;
  onCancel: () => void;
  isLoading?: boolean;
}

/**
 * Component for Uncle Mat to input custom words
 */
export const CustomWordInput: React.FC<CustomWordInputProps> = ({
  blankId,
  blankType,
  context,
  currentWord,
  onSubmit,
  onCancel,
  isLoading = false,
}) => {
  const [word, setWord] = useState(currentWord || '');
  const [error, setError] = useState<string | null>(null);

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const previewBg = useColorModeValue('blue.50', 'blue.900');

  const handleSubmit = async () => {
    // Validation
    const trimmedWord = word.trim();

    if (!trimmedWord) {
      setError('Please enter a word');
      return;
    }

    if (trimmedWord.length > 100) {
      setError('Word must be 100 characters or less');
      return;
    }

    // Check for inappropriate characters (basic validation)
    if (!/^[a-zA-Z0-9\s\-']+$/.test(trimmedWord)) {
      setError('Word contains invalid characters');
      return;
    }

    setError(null);

    try {
      await onSubmit(trimmedWord);
    } catch (err: any) {
      setError(err.message || 'Failed to create custom word');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) {
      handleSubmit();
    } else if (e.key === 'Escape') {
      onCancel();
    }
  };

  return (
    <Box
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      p={6}
      shadow="md"
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <VStack spacing={2} align="start">
          <HStack spacing={2}>
            <Icon as={FiPlus} color="brand.500" />
            <Text fontSize="lg" fontWeight="bold">
              Create Custom Word
            </Text>
          </HStack>
          <Text fontSize="sm" color="gray.600">
            Enter your own word for this blank. A video will be generated automatically.
          </Text>
        </VStack>

        <Divider />

        {/* Blank Context */}
        {context && (
          <Alert status="info" borderRadius="md">
            <AlertIcon />
            <Box>
              <AlertTitle fontSize="sm">Story Context</AlertTitle>
              <AlertDescription fontSize="xs">
                {context}
              </AlertDescription>
            </Box>
          </Alert>
        )}

        {/* Blank Type Badge */}
        <HStack>
          <Badge colorScheme="purple" fontSize="sm">
            {blankType}
          </Badge>
        </HStack>

        {/* Input */}
        <FormControl isInvalid={!!error}>
          <FormLabel fontSize="sm" fontWeight="semibold">
            Custom Word
          </FormLabel>
          <Input
            value={word}
            onChange={(e) => {
              setWord(e.target.value);
              setError(null);
            }}
            onKeyDown={handleKeyPress}
            placeholder={`Enter a ${blankType.toLowerCase()}...`}
            size="lg"
            fontSize="xl"
            fontWeight="bold"
            autoFocus
            disabled={isLoading}
            maxLength={100}
          />
          {error && <FormErrorMessage>{error}</FormErrorMessage>}
          {!error && (
            <FormHelperText>
              {word.length}/100 characters • Press Enter to create, Esc to cancel
            </FormHelperText>
          )}
        </FormControl>

        {/* Preview */}
        {word.trim() && (
          <Box bg={previewBg} p={4} borderRadius="md">
            <VStack spacing={2} align="start">
              <Text fontSize="xs" fontWeight="semibold" textTransform="uppercase">
                Preview
              </Text>
              <Text fontSize="2xl" fontWeight="bold" color="brand.600">
                {word.trim()}
              </Text>
              <Text fontSize="xs" color="gray.600">
                This word will be used as the final selection for this blank.
                A cartoon video will be generated for it.
              </Text>
            </VStack>
          </Box>
        )}

        {/* Actions */}
        <HStack spacing={3} justify="flex-end">
          <Button
            variant="ghost"
            onClick={onCancel}
            isDisabled={isLoading}
            leftIcon={<FiX />}
          >
            Cancel
          </Button>
          <Button
            colorScheme="brand"
            onClick={handleSubmit}
            isLoading={isLoading}
            loadingText="Creating..."
            leftIcon={<FiCheck />}
            isDisabled={!word.trim() || !!error}
          >
            Create Custom Word
          </Button>
        </HStack>

        {/* Help Text */}
        <Alert status="warning" borderRadius="md" fontSize="sm">
          <AlertIcon />
          <Box>
            <AlertDescription>
              Custom words will replace any previously selected submission and become
              the final word for this blank. Video generation may take 3-5 minutes.
            </AlertDescription>
          </Box>
        </Alert>
      </VStack>
    </Box>
  );
};

export default CustomWordInput;
