/**
 * Story With Blanks Component
 * Display story with blanks highlighted and interactive
 */
import React, { useMemo } from 'react';
import {
  Box,
  Text,
  Tooltip,
  Badge,
  useColorModeValue,
  VStack,
  HStack,
} from '@chakra-ui/react';
import { Blank, BlankSuggestion, BlankType } from '../../../../shared/types';
import {
  getBlankTypeDisplayName,
  isRelationalBlankType,
} from '../../../../shared/types/blank';

export interface StoryWithBlanksProps {
  storyText: string;
  blanks?: Blank[];
  blankSuggestions?: BlankSuggestion[];
  onBlankClick?: (blank: Blank | BlankSuggestion) => void;
  highlightSelected?: boolean;
  selectedPositions?: number[];
}

export const StoryWithBlanks: React.FC<StoryWithBlanksProps> = ({
  storyText,
  blanks,
  blankSuggestions,
  onBlankClick,
  highlightSelected = false,
  selectedPositions = [],
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const blankBgColor = useColorModeValue('yellow.100', 'yellow.800');
  const selectedBgColor = useColorModeValue('brand.100', 'brand.800');
  const relationalBgColor = useColorModeValue('purple.100', 'purple.800');

  // Tokenize story into words
  const words = useMemo(() => {
    if (!storyText) return [];
    return storyText.split(/(\s+)/);
  }, [storyText]);

  // Create a map of positions to blanks/suggestions
  const blankMap = useMemo(() => {
    const map: Record<number, Blank | BlankSuggestion> = {};

    if (blanks) {
      blanks.forEach((blank) => {
        map[blank.position] = blank;
      });
    }

    if (blankSuggestions) {
      blankSuggestions.forEach((suggestion) => {
        map[suggestion.position] = suggestion;
      });
    }

    return map;
  }, [blanks, blankSuggestions]);

  // Track current word position (non-whitespace)
  let wordPosition = -1;

  const renderWord = (word: string, index: number) => {
    // Skip whitespace
    if (/^\s+$/.test(word)) {
      return <Text key={index} as="span">{word}</Text>;
    }

    wordPosition++;
    const blank = blankMap[wordPosition];

    if (!blank) {
      return <Text key={index} as="span">{word}</Text>;
    }

    const isRelational = isRelationalBlankType(blank.blank_type as BlankType);
    const isSelected = highlightSelected && selectedPositions.includes(wordPosition);
    const isClickable = !!onBlankClick;

    const blankType = 'blank_type' in blank ? blank.blank_type : blank.blankType;
    const originalWord = 'original_word' in blank ? blank.original_word : blank.originalWord;

    return (
      <Tooltip
        key={index}
        label={
          <VStack align="start" spacing={1} p={1}>
            <Text fontSize="xs" fontWeight="bold">
              {getBlankTypeDisplayName(blankType as BlankType)}
            </Text>
            <Text fontSize="xs">Position: {wordPosition}</Text>
            {isRelational && 'reference_word' in blank && blank.reference_word && (
              <Text fontSize="xs">
                References: "{blank.reference_word}"
              </Text>
            )}
          </VStack>
        }
        hasArrow
        placement="top"
      >
        <Text
          as="span"
          bg={
            isSelected
              ? selectedBgColor
              : isRelational
              ? relationalBgColor
              : blankBgColor
          }
          px={1}
          py={0.5}
          borderRadius="md"
          fontWeight="bold"
          cursor={isClickable ? 'pointer' : 'default'}
          onClick={() => isClickable && onBlankClick(blank)}
          _hover={
            isClickable
              ? {
                  opacity: 0.8,
                  transform: 'scale(1.02)',
                  transition: 'all 0.2s',
                }
              : {}
          }
          transition="all 0.2s"
        >
          {originalWord}
        </Text>
      </Tooltip>
    );
  };

  // Show loading state if no story text
  if (!storyText) {
    return (
      <Box
        p={6}
        bg={bgColor}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
      >
        <Text color="gray.500" fontStyle="italic">
          Loading story...
        </Text>
      </Box>
    );
  }

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack spacing={4} align="stretch">
        {/* Legend */}
        {(blanks || blankSuggestions) && (
          <HStack spacing={4} justify="flex-end" flexWrap="wrap">
            <HStack spacing={2}>
              <Box w={4} h={4} bg={blankBgColor} borderRadius="sm" />
              <Text fontSize="xs" color="gray.600">
                Traditional Blank
              </Text>
            </HStack>
            <HStack spacing={2}>
              <Box w={4} h={4} bg={relationalBgColor} borderRadius="sm" />
              <Text fontSize="xs" color="gray.600">
                Relational Blank
              </Text>
            </HStack>
            {highlightSelected && (
              <HStack spacing={2}>
                <Box w={4} h={4} bg={selectedBgColor} borderRadius="sm" />
                <Text fontSize="xs" color="gray.600">
                  Selected
                </Text>
              </HStack>
            )}
          </HStack>
        )}

        {/* Story Text */}
        <Box>
          <Text
            fontSize="lg"
            lineHeight="2"
            fontFamily="serif"
            whiteSpace="pre-wrap"
          >
            {words.map((word, index) => renderWord(word, index))}
          </Text>
        </Box>

        {/* Summary Stats */}
        {(blanks || blankSuggestions) && (
          <HStack spacing={4} pt={2} borderTop="1px solid" borderColor={borderColor}>
            <Badge colorScheme="blue" fontSize="sm" px={3} py={1}>
              Total Blanks: {Object.keys(blankMap).length}
            </Badge>
            {highlightSelected && (
              <Badge colorScheme="green" fontSize="sm" px={3} py={1}>
                Selected: {selectedPositions.length}
              </Badge>
            )}
          </HStack>
        )}
      </VStack>
    </Box>
  );
};

export default StoryWithBlanks;
