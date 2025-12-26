/**
 * Blank Preview Component
 * Preview individual blank with context and type information
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Divider,
  useColorModeValue,
  Tooltip,
  Icon,
} from '@chakra-ui/react';
import {
  FiBook,
  FiLink,
  FiMessageSquare,
  FiMusic,
  FiVolume2,
} from 'react-icons/fi';
import { Blank, BlankType, BlankStatus } from '../../../../shared/types';
import {
  getBlankTypeDisplayName,
  isRelationalBlankType,
} from '../../../../shared/types/blank';

export interface BlankPreviewProps {
  blank: Blank;
  showContext?: boolean;
  showEducationalContent?: boolean;
  compact?: boolean;
}

export const BlankPreview: React.FC<BlankPreviewProps> = ({
  blank,
  showContext = true,
  showEducationalContent = false,
  compact = false,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const accentColor = useColorModeValue('brand.50', 'brand.900');

  const isRelational = isRelationalBlankType(blank.blankType as BlankType);

  // Get icon for blank type
  const getBlankTypeIcon = () => {
    if (blank.blankType === BlankType.RHYME) return FiMusic;
    if (blank.blankType === BlankType.HOMOPHONE) return FiVolume2;
    if (blank.blankType === BlankType.SYNONYM || blank.blankType === BlankType.ANTONYM) {
      return FiBook;
    }
    if (isRelational) return FiLink;
    return FiMessageSquare;
  };

  // Get status color
  const getStatusColor = () => {
    switch (blank.status) {
      case BlankStatus.FINALIZED:
        return 'green';
      case BlankStatus.SUBMITTED:
        return 'blue';
      case BlankStatus.IN_SESSION:
        return 'orange';
      default:
        return 'gray';
    }
  };

  if (compact) {
    return (
      <HStack
        p={3}
        bg={bgColor}
        borderRadius="md"
        border="1px solid"
        borderColor={borderColor}
        spacing={3}
      >
        <Icon as={getBlankTypeIcon()} color="brand.500" boxSize={5} />
        <VStack align="start" spacing={0} flex={1}>
          <Text fontWeight="bold" fontSize="md">
            "{blank.originalWord}"
          </Text>
          <Text fontSize="xs" color="gray.600">
            {getBlankTypeDisplayName(blank.blankType as BlankType)}
          </Text>
        </VStack>
        <Badge colorScheme={getStatusColor()} fontSize="xs">
          {blank.status}
        </Badge>
      </HStack>
    );
  }

  return (
    <Box
      p={5}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack spacing={4} align="stretch">
        {/* Header */}
        <HStack justify="space-between" align="start">
          <HStack spacing={3}>
            <Icon as={getBlankTypeIcon()} color="brand.500" boxSize={6} />
            <VStack align="start" spacing={0}>
              <Text fontSize="2xl" fontWeight="bold">
                "{blank.originalWord}"
              </Text>
              <Badge
                colorScheme={isRelational ? 'purple' : 'blue'}
                fontSize="sm"
                px={2}
                py={1}
              >
                {getBlankTypeDisplayName(blank.blankType as BlankType)}
              </Badge>
            </VStack>
          </HStack>

          <VStack align="end" spacing={1}>
            <Badge colorScheme={getStatusColor()} fontSize="sm" px={2} py={1}>
              {blank.status}
            </Badge>
            <Text fontSize="xs" color="gray.500">
              Position {blank.position}
            </Text>
          </VStack>
        </HStack>

        {/* Context */}
        {showContext && (blank.contextBefore || blank.contextAfter) && (
          <>
            <Divider />
            <Box p={3} bg={accentColor} borderRadius="md">
              <Text fontSize="sm" color="gray.700" mb={1} fontWeight="semibold">
                Context:
              </Text>
              <Text fontSize="md" fontStyle="italic">
                ...{blank.contextBefore}{' '}
                <Text as="span" fontWeight="bold" color="brand.600">
                  [{blank.originalWord}]
                </Text>{' '}
                {blank.contextAfter}...
              </Text>
            </Box>
          </>
        )}

        {/* Relational Information */}
        {isRelational && blank.referenceWord && (
          <>
            <Divider />
            <VStack align="start" spacing={2}>
              <HStack spacing={2}>
                <Icon as={FiLink} color="purple.500" />
                <Text fontSize="sm" fontWeight="semibold">
                  Relational Blank
                </Text>
              </HStack>

              <Box pl={6}>
                <Text fontSize="sm" color="gray.700">
                  References:{' '}
                  <Text as="span" fontWeight="bold" color="purple.600">
                    "{blank.referenceWord}"
                  </Text>{' '}
                  at position {blank.referencePosition}
                </Text>

                <Text fontSize="xs" color="gray.500" mt={1}>
                  {blank.blankType === BlankType.RHYME &&
                    'Child must provide a word that rhymes with the reference word'}
                  {blank.blankType === BlankType.HOMOPHONE &&
                    'Child must provide a word that sounds like the reference word'}
                  {blank.blankType === BlankType.SYNONYM &&
                    'Child must provide a word that means the same as the reference word'}
                  {blank.blankType === BlankType.ANTONYM &&
                    'Child must provide a word that is opposite to the reference word'}
                </Text>
              </Box>
            </VStack>
          </>
        )}

        {/* User-submitted word (if available) */}
        {blank.userWord && (
          <>
            <Divider />
            <VStack align="start" spacing={1}>
              <Text fontSize="sm" fontWeight="semibold" color="gray.700">
                User's Answer:
              </Text>
              <Text fontSize="lg" fontWeight="bold" color="green.600">
                "{blank.userWord}"
              </Text>
              {blank.validationFeedback && (
                <Text fontSize="sm" color="gray.600" fontStyle="italic">
                  {blank.validationFeedback}
                </Text>
              )}
            </VStack>
          </>
        )}

        {/* Educational Content */}
        {showEducationalContent && blank.educationalContent && (
          <>
            <Divider />
            <VStack align="start" spacing={3}>
              <Text fontSize="sm" fontWeight="semibold" color="gray.700">
                Educational Content:
              </Text>

              {blank.educationalContent.definition && (
                <Box>
                  <Text fontSize="xs" color="gray.600" fontWeight="semibold" mb={1}>
                    Definition:
                  </Text>
                  <Text fontSize="sm" color="gray.700">
                    {blank.educationalContent.definition}
                  </Text>
                </Box>
              )}

              {blank.educationalContent.examples &&
                blank.educationalContent.examples.length > 0 && (
                  <Box>
                    <Text fontSize="xs" color="gray.600" fontWeight="semibold" mb={1}>
                      Examples:
                    </Text>
                    <VStack align="start" spacing={1} pl={3}>
                      {blank.educationalContent.examples.map((example: string, idx: number) => (
                        <Text key={idx} fontSize="sm" color="gray.700">
                          • {example}
                        </Text>
                      ))}
                    </VStack>
                  </Box>
                )}

              {blank.educationalContent.mini_game_type && (
                <Box>
                  <Badge colorScheme="green" fontSize="xs">
                    Mini-game: {blank.educationalContent.mini_game_type}
                  </Badge>
                </Box>
              )}
            </VStack>
          </>
        )}
      </VStack>
    </Box>
  );
};

export default BlankPreview;
