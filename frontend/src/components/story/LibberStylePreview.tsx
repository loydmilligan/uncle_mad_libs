/**
 * LibberStylePreview Component
 * Shows the story with blanks formatted exactly as Libbers will see them.
 * Selected blanks are shown as actual blank lines with word type labels.
 * Unselected suggestions are highlighted but show the original word.
 */
import React, { useMemo } from 'react';
import {
  Box,
  Text,
  VStack,
  Heading,
  Divider,
} from '@chakra-ui/react';

export interface BlankSuggestion {
  id: string;
  originalWord: string;
  wordType: string;
  charStart: number; // Character start position in the story text
  charEnd: number;   // Character end position in the story text
  isSelected: boolean;
  hint?: string;
}

interface LibberStylePreviewProps {
  title: string;
  storyText: string;
  suggestions: BlankSuggestion[];
  selectedIds: Set<string>;
}

export const LibberStylePreview: React.FC<LibberStylePreviewProps> = ({
  title,
  storyText,
  suggestions,
  selectedIds,
}) => {
  // Process story text to insert blanks and highlights
  const processedContent = useMemo(() => {
    if (!storyText || suggestions.length === 0) {
      return [{ type: 'text' as const, content: storyText }];
    }

    // Sort suggestions by charStart (ascending) to process in order
    const sortedSuggestions = [...suggestions].sort((a, b) => a.charStart - b.charStart);

    const result: Array<
      | { type: 'text'; content: string }
      | { type: 'blank'; wordType: string; originalWord: string }
      | { type: 'suggestion'; originalWord: string; wordType: string }
    > = [];

    let lastIndex = 0;

    for (const suggestion of sortedSuggestions) {
      // Add text before this suggestion using verified character positions
      if (suggestion.charStart > lastIndex) {
        const textBefore = storyText.slice(lastIndex, suggestion.charStart);
        if (textBefore) {
          result.push({ type: 'text', content: textBefore });
        }
      }

      const isSelected = selectedIds.has(suggestion.id);

      if (isSelected) {
        // REPLACE the word with a blank (not add alongside)
        result.push({
          type: 'blank',
          wordType: suggestion.wordType,
          originalWord: suggestion.originalWord,
        });
      } else {
        // Show as highlighted suggestion (word still visible)
        result.push({
          type: 'suggestion',
          originalWord: suggestion.originalWord,
          wordType: suggestion.wordType,
        });
      }

      // Move past this word using verified end position
      lastIndex = suggestion.charEnd;
    }

    // Add remaining text after last suggestion
    if (lastIndex < storyText.length) {
      result.push({ type: 'text', content: storyText.slice(lastIndex) });
    }

    return result;
  }, [storyText, suggestions, selectedIds]);

  // Render a blank element (what Libbers will see)
  const renderBlank = (wordType: string, key: string) => (
    <Box
      key={key}
      display="inline-flex"
      flexDirection="column"
      alignItems="center"
      mx={1}
      verticalAlign="bottom"
    >
      <Box
        borderBottomWidth="2px"
        borderBottomColor="purple.500"
        minW="80px"
        textAlign="center"
        pb={1}
      >
        <Text
          as="span"
          color="transparent"
          userSelect="none"
        >
          ________
        </Text>
      </Box>
      <Text
        fontSize="xs"
        color="purple.600"
        fontStyle="italic"
        mt={0.5}
      >
        ({wordType})
      </Text>
    </Box>
  );

  // Render a suggestion (highlighted word)
  const renderSuggestion = (word: string, wordType: string, key: string) => (
    <Box
      key={key}
      as="span"
      display="inline"
      position="relative"
    >
      <Text
        as="mark"
        bg="yellow.100"
        px={1}
        borderRadius="sm"
        color="gray.800"
        cursor="pointer"
        _hover={{
          bg: 'yellow.200',
        }}
        title={`Click to select as ${wordType}`}
      >
        {word}
      </Text>
    </Box>
  );

  return (
    <Box
      bg="white"
      borderRadius="xl"
      borderWidth="2px"
      borderColor="gray.200"
      overflow="hidden"
    >
      {/* Header */}
      <Box
        bg="gradient-to-r"
        bgGradient="linear(to-r, purple.500, purple.600)"
        px={6}
        py={4}
      >
        <Heading
          as="h2"
          size="lg"
          color="white"
          textAlign="center"
        >
          {title || 'Untitled Story'}
        </Heading>
      </Box>

      {/* Story Content */}
      <Box p={6}>
        <Box
          fontFamily="Georgia, 'Times New Roman', serif"
          fontSize="lg"
          lineHeight="2.2"
          color="gray.800"
        >
          {processedContent.map((segment, idx) => {
            switch (segment.type) {
              case 'text':
                // Preserve paragraph breaks
                return segment.content.split('\n\n').map((paragraph, pIdx) => (
                  <React.Fragment key={`${idx}-${pIdx}`}>
                    {pIdx > 0 && <Box h={4} />}
                    <Text as="span" textIndent={pIdx === 0 ? '2em' : undefined}>
                      {paragraph}
                    </Text>
                  </React.Fragment>
                ));
              case 'blank':
                return renderBlank(segment.wordType, `blank-${idx}`);
              case 'suggestion':
                return renderSuggestion(
                  segment.originalWord,
                  segment.wordType,
                  `suggestion-${idx}`
                );
              default:
                return null;
            }
          })}
        </Box>

        <Divider my={6} />

        {/* Footer */}
        <Text
          textAlign="center"
          fontStyle="italic"
          color="purple.600"
          fontSize="lg"
        >
          The End
        </Text>
      </Box>

      {/* Legend */}
      <Box
        bg="gray.50"
        px={6}
        py={3}
        borderTopWidth="1px"
        borderTopColor="gray.200"
      >
        <VStack align="start" spacing={1}>
          <Text fontSize="sm" color="gray.600">
            <Box
              as="span"
              display="inline-block"
              borderBottomWidth="2px"
              borderBottomColor="purple.500"
              w="40px"
              mr={2}
            />
            = Selected blank (what Libbers will fill in)
          </Text>
          <Text fontSize="sm" color="gray.600">
            <Text
              as="mark"
              bg="yellow.100"
              px={1}
              fontSize="sm"
              mr={2}
            >
              word
            </Text>
            = Available suggestion (click to select)
          </Text>
        </VStack>
      </Box>
    </Box>
  );
};

export default LibberStylePreview;
