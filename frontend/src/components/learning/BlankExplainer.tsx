/**
 * BlankExplainer Component
 * Explains what a blank type is and shows definition with examples
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Heading,
  Badge,
  Icon,
  Divider,
  useColorModeValue,
  List,
  ListItem,
  ListIcon,
} from '@chakra-ui/react';
import { FiBook, FiCheckCircle } from 'react-icons/fi';
import { BlankType, getBlankTypeDisplayName } from '../../../../shared/types';

export interface BlankExplainerProps {
  /** Type of blank to explain */
  blankType: BlankType;
  /** Definition text */
  definition: string;
  /** Example words/phrases */
  examples: string[];
  /** Reference word (for relational blanks) */
  referenceWord?: string;
  /** Compact mode */
  compact?: boolean;
}

/**
 * Component that explains a blank type with definition and examples
 */
export const BlankExplainer: React.FC<BlankExplainerProps> = ({
  blankType,
  definition,
  examples,
  referenceWord,
  compact = false,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const accentColor = useColorModeValue('blue.50', 'blue.900');
  const headingColor = useColorModeValue('blue.700', 'blue.300');

  const displayName = getBlankTypeDisplayName(blankType);

  // Get color scheme for blank type
  const getColorScheme = (): string => {
    switch (blankType) {
      case BlankType.NOUN:
      case BlankType.PROPER_NOUN:
        return 'blue';
      case BlankType.VERB:
        return 'green';
      case BlankType.ADJECTIVE:
        return 'purple';
      case BlankType.ADVERB:
        return 'orange';
      case BlankType.RHYME:
      case BlankType.HOMOPHONE:
      case BlankType.SYNONYM:
      case BlankType.ANTONYM:
        return 'pink';
      default:
        return 'gray';
    }
  };

  if (compact) {
    return (
      <Box
        p={4}
        bg={bgColor}
        borderRadius="md"
        border="1px solid"
        borderColor={borderColor}
      >
        <HStack spacing={3} mb={3}>
          <Icon as={FiBook} color={`${getColorScheme()}.500`} boxSize={5} />
          <Badge colorScheme={getColorScheme()} fontSize="md">
            {displayName}
          </Badge>
          {referenceWord && (
            <Text fontSize="sm" color="gray.600">
              (related to: <strong>{referenceWord}</strong>)
            </Text>
          )}
        </HStack>

        <Text fontSize="sm" color="gray.700">
          {definition}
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
      boxShadow="md"
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack spacing={3}>
          <Icon as={FiBook} color={`${getColorScheme()}.500`} boxSize={8} />
          <VStack align="start" spacing={1}>
            <HStack spacing={2}>
              <Heading size="lg" color={headingColor}>
                {displayName}
              </Heading>
              <Badge colorScheme={getColorScheme()} fontSize="sm" px={2}>
                {blankType}
              </Badge>
            </HStack>
            {referenceWord && (
              <Text fontSize="sm" color="gray.600">
                Related to the word: <strong>"{referenceWord}"</strong>
              </Text>
            )}
          </VStack>
        </HStack>

        <Divider />

        {/* Definition */}
        <Box bg={accentColor} p={4} borderRadius="md">
          <Text fontSize="sm" fontWeight="semibold" color={headingColor} mb={2}>
            DEFINITION
          </Text>
          <Text fontSize="md" lineHeight="tall">
            {definition}
          </Text>
        </Box>

        {/* Examples */}
        {examples && examples.length > 0 && (
          <Box>
            <Text fontSize="sm" fontWeight="semibold" color={headingColor} mb={3}>
              EXAMPLES
            </Text>
            <List spacing={2}>
              {examples.map((example, index) => (
                <ListItem key={index} display="flex" alignItems="center">
                  <ListIcon as={FiCheckCircle} color={`${getColorScheme()}.500`} />
                  <Text fontSize="md">{example}</Text>
                </ListItem>
              ))}
            </List>
          </Box>
        )}

        {/* Special note for relational blanks */}
        {referenceWord && (
          <Box
            p={3}
            bg="yellow.50"
            borderRadius="md"
            border="1px solid"
            borderColor="yellow.200"
          >
            <Text fontSize="sm" color="yellow.800">
              💡 <strong>Tip:</strong> Think about how your word relates to "{referenceWord}
              ". Your word should {getRelationshipHint(blankType)}.
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  );
};

/**
 * Get hint text for relational blank types
 */
function getRelationshipHint(blankType: BlankType): string {
  switch (blankType) {
    case BlankType.RHYME:
      return 'rhyme with it (sound similar at the end)';
    case BlankType.HOMOPHONE:
      return 'sound the same but have a different meaning';
    case BlankType.SYNONYM:
      return 'have a similar meaning';
    case BlankType.ANTONYM:
      return 'have the opposite meaning';
    default:
      return 'be related to it';
  }
}

export default BlankExplainer;
