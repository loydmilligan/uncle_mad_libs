/**
 * WordExamples Component
 * Shows example usage of words with context
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Icon,
  useColorModeValue,
  List,
  ListItem,
  Badge,
} from '@chakra-ui/react';
import { FiBookOpen, FiMessageCircle } from 'react-icons/fi';
import { BlankType, getBlankTypeDisplayName } from '../../../../shared/types';

export interface WordExample {
  example: string;
  highlight?: string; // Word to highlight in the example
}

export interface WordExamplesProps {
  /** Type of blank */
  blankType: BlankType;
  /** Example sentences/phrases */
  examples: WordExample[] | string[];
  /** Title for the examples section */
  title?: string;
  /** Show blank type badge */
  showBlankType?: boolean;
  /** User prompt or instruction */
  userPrompt?: string;
}

/**
 * Component to display word examples with optional highlighting
 */
export const WordExamples: React.FC<WordExamplesProps> = ({
  blankType,
  examples,
  title = 'Example Usage',
  showBlankType = true,
  userPrompt,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const accentColor = useColorModeValue('green.50', 'green.900');
  const highlightBg = useColorModeValue('yellow.100', 'yellow.700');

  // Normalize examples to WordExample format
  const normalizedExamples: WordExample[] = examples.map((ex) =>
    typeof ex === 'string' ? { example: ex } : ex
  );

  /**
   * Highlight word in example text
   */
  const highlightWord = (text: string, word?: string) => {
    if (!word) return text;

    const parts = text.split(new RegExp(`(${word})`, 'gi'));

    return parts.map((part, index) =>
      part.toLowerCase() === word.toLowerCase() ? (
        <Text
          key={index}
          as="span"
          bg={highlightBg}
          px={1}
          borderRadius="sm"
          fontWeight="bold"
        >
          {part}
        </Text>
      ) : (
        part
      )
    );
  };

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      boxShadow="md"
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={3}>
            <Icon as={FiBookOpen} color="green.500" boxSize={6} />
            <Text fontSize="xl" fontWeight="bold">
              {title}
            </Text>
          </HStack>

          {showBlankType && (
            <Badge colorScheme="green" fontSize="sm" px={3}>
              {getBlankTypeDisplayName(blankType)}
            </Badge>
          )}
        </HStack>

        {/* User Prompt */}
        {userPrompt && (
          <Box
            p={3}
            bg="blue.50"
            borderRadius="md"
            border="1px solid"
            borderColor="blue.200"
          >
            <HStack spacing={2} align="start">
              <Icon as={FiMessageCircle} color="blue.500" mt={0.5} />
              <Text fontSize="sm" color="blue.800">
                {userPrompt}
              </Text>
            </HStack>
          </Box>
        )}

        {/* Examples List */}
        <Box bg={accentColor} p={4} borderRadius="md">
          <List spacing={4}>
            {normalizedExamples.map((example, index) => (
              <ListItem
                key={index}
                p={3}
                bg={bgColor}
                borderRadius="md"
                border="1px solid"
                borderColor={borderColor}
              >
                <HStack align="start" spacing={3}>
                  <Text
                    fontSize="xl"
                    fontWeight="bold"
                    color="green.500"
                    minW="30px"
                  >
                    {index + 1}.
                  </Text>
                  <Text fontSize="md" lineHeight="tall" flex={1}>
                    {highlightWord(example.example, example.highlight)}
                  </Text>
                </HStack>
              </ListItem>
            ))}
          </List>
        </Box>

        {/* Tip */}
        <Box
          p={3}
          bg="purple.50"
          borderRadius="md"
          border="1px solid"
          borderColor="purple.200"
        >
          <Text fontSize="sm" color="purple.800">
            💡 <strong>Tip:</strong> Pay attention to how each word is used in context. This
            will help you choose the right {getBlankTypeDisplayName(blankType).toLowerCase()}{' '}
            for your story!
          </Text>
        </Box>
      </VStack>
    </Box>
  );
};

export default WordExamples;
