/**
 * Blank Suggestion List Component
 * List of AI-suggested blanks with selection/approval
 */
import React, { useMemo } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Checkbox,
  Badge,
  Button,
  Divider,
  useColorModeValue,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
} from '@chakra-ui/react';
import { FiCheckSquare, FiSquare } from 'react-icons/fi';
import { useMadLibStore } from '../../store/madlibStore';
import { BlankSuggestion, BlankType } from '../../../../shared/types';
import { getBlankTypeDisplayName, isRelationalBlankType } from '../../../../shared/types/blank';

export interface BlankSuggestionListProps {
  onSelectionChange?: (selectedCount: number) => void;
}

export const BlankSuggestionList: React.FC<BlankSuggestionListProps> = ({
  onSelectionChange,
}) => {
  const {
    analysisResults,
    selectedBlanks,
    toggleBlankSelection,
    setSelectedBlanks,
  } = useMadLibStore();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  // Group suggestions by type
  const groupedSuggestions = useMemo(() => {
    if (!analysisResults?.suggestions) return {};

    const groups: Record<string, BlankSuggestion[]> = {};

    analysisResults.suggestions.forEach((suggestion) => {
      // Use blankType (camelCase from API response)
      const type = suggestion.blankType || (suggestion as any).blank_type;
      if (!groups[type]) {
        groups[type] = [];
      }
      groups[type].push(suggestion);
    });

    return groups;
  }, [analysisResults]);

  const isBlankSelected = (blank: BlankSuggestion): boolean => {
    // Use unique ID instead of position for reliable selection
    return selectedBlanks.some((b) => b.id === blank.id);
  };

  const handleToggleBlank = (blank: BlankSuggestion) => {
    toggleBlankSelection(blank);

    if (onSelectionChange) {
      const newCount = isBlankSelected(blank)
        ? selectedBlanks.length - 1
        : selectedBlanks.length + 1;
      onSelectionChange(newCount);
    }
  };

  const handleSelectAll = () => {
    if (analysisResults?.suggestions) {
      setSelectedBlanks(analysisResults.suggestions);
      if (onSelectionChange) {
        onSelectionChange(analysisResults.suggestions.length);
      }
    }
  };

  const handleSelectNone = () => {
    setSelectedBlanks([]);
    if (onSelectionChange) {
      onSelectionChange(0);
    }
  };

  if (!analysisResults) {
    return (
      <Box p={8} textAlign="center">
        <Text color="gray.500" fontSize="lg">
          No analysis results available
        </Text>
        <Text color="gray.400" fontSize="sm" mt={2}>
          Analyze a story first to see blank suggestions
        </Text>
      </Box>
    );
  }

  const totalSuggestions = analysisResults.suggestions.length;
  const selectedCount = selectedBlanks.length;

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack justify="space-between" align="center">
          <VStack align="start" spacing={0}>
            <Text fontSize="lg" fontWeight="bold">
              Suggested Blanks
            </Text>
            <Text fontSize="sm" color="gray.600">
              {selectedCount} of {totalSuggestions} selected
            </Text>
          </VStack>

          <HStack spacing={2}>
            <Button
              size="sm"
              leftIcon={<FiCheckSquare />}
              onClick={handleSelectAll}
              variant="outline"
            >
              Select All
            </Button>
            <Button
              size="sm"
              leftIcon={<FiSquare />}
              onClick={handleSelectNone}
              variant="outline"
            >
              Clear
            </Button>
          </HStack>
        </HStack>

        <Divider />

        {/* Stats */}
        <HStack spacing={4}>
          <Badge colorScheme="blue" fontSize="sm" px={2} py={1}>
            Traditional: {analysisResults.traditionalCount}
          </Badge>
          <Badge colorScheme="purple" fontSize="sm" px={2} py={1}>
            Relational: {analysisResults.relationalCount}
          </Badge>
        </HStack>

        {/* Grouped Suggestions */}
        <Accordion allowMultiple defaultIndex={[0]}>
          {Object.entries(groupedSuggestions).map(([blankType, suggestions]) => {
            const isRelational = isRelationalBlankType(blankType as BlankType);
            const selectedInGroup = suggestions.filter((s) => isBlankSelected(s)).length;

            return (
              <AccordionItem key={blankType}>
                <h3>
                  <AccordionButton>
                    <HStack flex={1} spacing={3}>
                      <Badge
                        colorScheme={isRelational ? 'purple' : 'blue'}
                        px={2}
                        py={1}
                      >
                        {getBlankTypeDisplayName(blankType as BlankType)}
                      </Badge>
                      <Text fontSize="sm" color="gray.600">
                        {selectedInGroup}/{suggestions.length} selected
                      </Text>
                    </HStack>
                    <AccordionIcon />
                  </AccordionButton>
                </h3>
                <AccordionPanel pb={4}>
                  <VStack spacing={2} align="stretch">
                    {suggestions.map((suggestion) => (
                      <BlankSuggestionItem
                        key={suggestion.id}
                        suggestion={suggestion}
                        isSelected={isBlankSelected(suggestion)}
                        onToggle={() => handleToggleBlank(suggestion)}
                        hoverBg={hoverBg}
                      />
                    ))}
                  </VStack>
                </AccordionPanel>
              </AccordionItem>
            );
          })}
        </Accordion>
      </VStack>
    </Box>
  );
};

/**
 * Individual Blank Suggestion Item
 */
interface BlankSuggestionItemProps {
  suggestion: BlankSuggestion;
  isSelected: boolean;
  onToggle: () => void;
  hoverBg: string;
}

const BlankSuggestionItem: React.FC<BlankSuggestionItemProps> = ({
  suggestion,
  isSelected,
  onToggle,
  hoverBg,
}) => {
  // Support both camelCase (new) and snake_case (legacy) field names
  const blankType = suggestion.blankType || (suggestion as any).blank_type;
  const originalWord = suggestion.originalWord || (suggestion as any).original_word;
  const contextBefore = suggestion.contextBefore || (suggestion as any).context_before || '';
  const contextAfter = suggestion.contextAfter || (suggestion as any).context_after || '';
  const referenceWord = suggestion.referenceWord || (suggestion as any).reference_word;
  const referenceWordIndex = suggestion.referenceWordIndex ?? (suggestion as any).reference_word_index ?? (suggestion as any).reference_position;
  const wordIndex = suggestion.wordIndex ?? (suggestion as any).word_index;
  const confidence = suggestion.confidence ?? 1.0;

  const isRelational = isRelationalBlankType(blankType as BlankType);

  return (
    <Box
      p={3}
      borderRadius="md"
      border="1px solid"
      borderColor={isSelected ? 'brand.500' : 'gray.200'}
      bg={isSelected ? 'brand.50' : 'transparent'}
      _hover={{ bg: hoverBg }}
      cursor="pointer"
      onClick={onToggle}
      transition="all 0.2s"
    >
      <HStack spacing={3} align="start">
        <Checkbox
          isChecked={isSelected}
          onChange={onToggle}
          colorScheme="brand"
          size="lg"
          mt={1}
        />

        <VStack align="start" spacing={1} flex={1}>
          <HStack spacing={2}>
            <Text fontWeight="bold" fontSize="lg">
              "{originalWord}"
            </Text>
            <Badge colorScheme="gray" fontSize="xs">
              Word #{wordIndex}
            </Badge>
            {confidence < 1.0 && (
              <Badge colorScheme="yellow" fontSize="xs">
                ~{Math.round(confidence * 100)}% match
              </Badge>
            )}
          </HStack>

          {/* Context */}
          {(contextBefore || contextAfter) && (
            <Text fontSize="sm" color="gray.600" fontStyle="italic">
              ...{contextBefore}{' '}
              <Text as="span" fontWeight="bold" color="brand.600">
                [{originalWord}]
              </Text>{' '}
              {contextAfter}...
            </Text>
          )}

          {/* Relational Info */}
          {isRelational && referenceWord && (
            <HStack spacing={2} mt={1}>
              <Badge colorScheme="purple" fontSize="xs">
                References
              </Badge>
              <Text fontSize="sm" color="purple.600">
                "{referenceWord}" {referenceWordIndex !== undefined && `(word #${referenceWordIndex})`}
              </Text>
            </HStack>
          )}
        </VStack>
      </HStack>
    </Box>
  );
};

export default BlankSuggestionList;
