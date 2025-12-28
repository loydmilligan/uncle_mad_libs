/**
 * Contribution Highlight Component
 * Displays Libber's contribution information with visual emphasis
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Badge,
  Icon,
  useColorModeValue,
  Tooltip,
} from '@chakra-ui/react';
import { FiStar, FiCheckCircle, FiCircle, FiClock } from 'react-icons/fi';

export interface Contribution {
  id: string;
  blankPosition: number;
  blankType: string;
  submittedWord: string;
  isSelected: boolean;
  timestamp?: string;
  videoClipUrl?: string;
}

export interface ContributionHighlightProps {
  /** Contribution data */
  contribution: Contribution;
  /** Show detailed information */
  detailed?: boolean;
  /** Callback when contribution is clicked */
  onClick?: () => void;
  /** Show timestamp */
  showTimestamp?: boolean;
}

export const ContributionHighlight: React.FC<ContributionHighlightProps> = ({
  contribution,
  detailed = false,
  onClick,
  showTimestamp = true,
}) => {
  const bgColor = useColorModeValue('white', 'gray.800');
  const selectedBg = useColorModeValue('yellow.50', 'yellow.900');
  const notSelectedBg = useColorModeValue('gray.50', 'gray.700');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const selectedBorder = useColorModeValue('yellow.400', 'yellow.600');

  const isSelected = contribution.isSelected;
  const background = isSelected ? selectedBg : notSelectedBg;
  const border = isSelected ? selectedBorder : borderColor;

  // Format timestamp
  const formatTimestamp = (timestamp?: string): string => {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Box
      bg={background}
      border="2px"
      borderColor={border}
      borderRadius="lg"
      p={4}
      cursor={onClick ? 'pointer' : 'default'}
      onClick={onClick}
      _hover={onClick ? { transform: 'translateY(-2px)', shadow: 'md' } : {}}
      transition="all 0.2s"
    >
      <VStack align="stretch" spacing={3}>
        {/* Header */}
        <HStack justify="space-between">
          <HStack spacing={2}>
            <Icon
              as={isSelected ? FiCheckCircle : FiCircle}
              color={isSelected ? 'yellow.500' : 'gray.400'}
              boxSize={5}
            />
            <Text fontWeight="bold" fontSize="sm" color="gray.500">
              Blank #{contribution.blankPosition}
            </Text>
            <Badge colorScheme={isSelected ? 'yellow' : 'gray'} fontSize="xs">
              {contribution.blankType}
            </Badge>
          </HStack>

          {isSelected && (
            <Tooltip label="This word was chosen for the final story!">
              <HStack spacing={1}>
                <Icon as={FiStar} color="yellow.500" />
                <Text fontSize="xs" color="yellow.600" fontWeight="bold">
                  Selected!
                </Text>
              </HStack>
            </Tooltip>
          )}
        </HStack>

        {/* Word Display */}
        <Box
          bg={bgColor}
          p={3}
          borderRadius="md"
          border="1px"
          borderColor={borderColor}
        >
          <Text
            fontSize="xl"
            fontWeight="bold"
            color={isSelected ? 'yellow.600' : 'gray.700'}
            textAlign="center"
          >
            "{contribution.submittedWord}"
          </Text>
        </Box>

        {/* Detailed Information */}
        {detailed && (
          <VStack align="stretch" spacing={2} pt={2} borderTop="1px" borderColor={borderColor}>
            {showTimestamp && contribution.timestamp && (
              <HStack spacing={2} fontSize="xs" color="gray.500">
                <Icon as={FiClock} />
                <Text>Submitted {formatTimestamp(contribution.timestamp)}</Text>
              </HStack>
            )}

            {isSelected && (
              <Text fontSize="sm" color="green.600" fontWeight="medium">
                ✓ Your word made it into the final story!
              </Text>
            )}

            {!isSelected && (
              <Text fontSize="sm" color="gray.500">
                Thank you for your submission!
              </Text>
            )}
          </VStack>
        )}
      </VStack>
    </Box>
  );
};

/**
 * Contribution List Component
 * Displays multiple contributions in a grid or list
 */
export interface ContributionListProps {
  /** Array of contributions */
  contributions: Contribution[];
  /** Layout mode */
  layout?: 'grid' | 'list';
  /** Show detailed information */
  detailed?: boolean;
  /** Callback when contribution is clicked */
  onContributionClick?: (contribution: Contribution) => void;
}

export const ContributionList: React.FC<ContributionListProps> = ({
  contributions,
  layout = 'grid',
  detailed = false,
  onContributionClick,
}) => {
  const selectedCount = contributions.filter((c) => c.isSelected).length;
  const totalCount = contributions.length;

  if (contributions.length === 0) {
    return (
      <Box p={8} textAlign="center" color="gray.500">
        <Text>No contributions yet</Text>
      </Box>
    );
  }

  return (
    <VStack align="stretch" spacing={4}>
      {/* Summary */}
      <HStack justify="space-between" pb={2} borderBottom="2px" borderColor="gray.200">
        <Text fontWeight="bold">Your Contributions</Text>
        <HStack spacing={2}>
          <Badge colorScheme="yellow" fontSize="sm">
            {selectedCount} Selected
          </Badge>
          <Badge colorScheme="gray" fontSize="sm">
            {totalCount} Total
          </Badge>
        </HStack>
      </HStack>

      {/* Contributions */}
      <Box
        display={layout === 'grid' ? 'grid' : 'flex'}
        gridTemplateColumns={layout === 'grid' ? 'repeat(auto-fill, minmax(250px, 1fr))' : undefined}
        flexDirection={layout === 'list' ? 'column' : undefined}
        gap={4}
      >
        {contributions.map((contribution) => (
          <ContributionHighlight
            key={contribution.id}
            contribution={contribution}
            detailed={detailed}
            onClick={onContributionClick ? () => onContributionClick(contribution) : undefined}
          />
        ))}
      </Box>
    </VStack>
  );
};
