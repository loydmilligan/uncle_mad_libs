/**
 * MetadataBox Component
 * A collapsible, stateful box for editing story metadata (characters, setting, plot, moral)
 * with color-coded states and action buttons.
 */
import React, { useState, useEffect } from 'react';
import {
  Box,
  Collapse,
  HStack,
  VStack,
  IconButton,
  Button,
  Text,
  Icon,
  Tooltip,
  useDisclosure,
} from '@chakra-ui/react';
import {
  FiChevronRight,
  FiChevronDown,
  FiEdit2,
  FiSave,
  FiX,
  FiRefreshCw,
  FiCheck,
} from 'react-icons/fi';

export type MetadataBoxState =
  | 'unopened'
  | 'active'
  | 'pending'
  | 'editing'
  | 'accepted';

interface MetadataBoxProps {
  title: string;
  state: MetadataBoxState;
  children: React.ReactNode;
  editContent?: React.ReactNode;
  onStateChange: (state: MetadataBoxState) => void;
  onSave?: () => void;
  onCancel?: () => void;
  onRegenerate?: () => Promise<void>;
  onAccept?: () => void;
  isRegenerating?: boolean;
}

const stateStyles: Record<MetadataBoxState, {
  borderColor: string;
  bgColor: string;
  headerBg: string;
}> = {
  unopened: {
    borderColor: 'gray.300',
    bgColor: 'gray.50',
    headerBg: 'gray.100',
  },
  active: {
    borderColor: 'purple.500',
    bgColor: 'purple.50',
    headerBg: 'purple.100',
  },
  pending: {
    borderColor: 'purple.300',
    bgColor: 'purple.25',
    headerBg: 'purple.50',
  },
  editing: {
    borderColor: 'purple.600',
    bgColor: 'white',
    headerBg: 'purple.100',
  },
  accepted: {
    borderColor: 'green.500',
    bgColor: 'green.50',
    headerBg: 'green.100',
  },
};

export const MetadataBox: React.FC<MetadataBoxProps> = ({
  title,
  state,
  children,
  editContent,
  onStateChange,
  onSave,
  onCancel,
  onRegenerate,
  onAccept,
  isRegenerating = false,
}) => {
  const { isOpen, onToggle, onOpen, onClose } = useDisclosure();
  const [isExpanded, setIsExpanded] = useState(false);

  const styles = stateStyles[state];
  const isEditing = state === 'editing';
  const isAccepted = state === 'accepted';

  // Handle expansion
  useEffect(() => {
    if (state === 'active' || state === 'editing' || state === 'pending') {
      setIsExpanded(true);
    }
  }, [state]);

  const handleHeaderClick = () => {
    if (isEditing) return; // Don't allow collapse while editing

    if (!isExpanded) {
      // Opening for first time or reopening
      setIsExpanded(true);
      onStateChange(state === 'unopened' ? 'active' : state === 'accepted' ? 'active' : 'active');
    } else {
      // Collapsing
      setIsExpanded(false);
      if (state === 'active') {
        onStateChange('pending');
      }
    }
  };

  const handleFocus = () => {
    if (state === 'pending') {
      onStateChange('active');
    }
  };

  const handleEdit = () => {
    onStateChange('editing');
  };

  const handleSave = () => {
    onSave?.();
    onStateChange('active');
  };

  const handleCancel = () => {
    onCancel?.();
    onStateChange('active');
  };

  const handleRegenerate = async () => {
    onStateChange('editing');
    await onRegenerate?.();
  };

  const handleAccept = () => {
    onAccept?.();
    onStateChange('accepted');
  };

  return (
    <Box
      borderWidth="2px"
      borderColor={styles.borderColor}
      borderRadius="lg"
      overflow="hidden"
      transition="all 0.2s"
      onClick={handleFocus}
      _hover={!isEditing ? { boxShadow: 'sm' } : undefined}
    >
      {/* Header */}
      <HStack
        bg={styles.headerBg}
        px={4}
        py={3}
        cursor={isEditing ? 'default' : 'pointer'}
        onClick={handleHeaderClick}
        justify="space-between"
      >
        <HStack spacing={2}>
          <Icon
            as={isExpanded ? FiChevronDown : FiChevronRight}
            color={isAccepted ? 'green.600' : 'gray.600'}
          />
          <Text
            fontWeight="semibold"
            color={isAccepted ? 'green.700' : state === 'active' || state === 'editing' ? 'purple.700' : 'gray.700'}
          >
            {title}
          </Text>
        </HStack>

        {/* Status indicator */}
        <HStack spacing={2}>
          {isAccepted && (
            <Icon as={FiCheck} color="green.500" boxSize={5} />
          )}
          {(state === 'pending' || state === 'active') && !isAccepted && (
            <Box w={3} h={3} borderRadius="full" bg="purple.400" />
          )}
          {state === 'unopened' && (
            <Box w={3} h={3} borderRadius="full" bg="gray.300" />
          )}
        </HStack>
      </HStack>

      {/* Content */}
      <Collapse in={isExpanded} animateOpacity>
        <Box bg={styles.bgColor} p={4}>
          {/* Display or Edit content */}
          <Box mb={4}>
            {isEditing && editContent ? editContent : children}
          </Box>

          {/* Action Buttons */}
          <HStack spacing={2} justify="flex-end" borderTop="1px" borderColor="gray.200" pt={3}>
            {isEditing ? (
              <>
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<FiX />}
                  onClick={handleCancel}
                >
                  Cancel
                </Button>
                <Button
                  size="sm"
                  colorScheme="purple"
                  leftIcon={<FiSave />}
                  onClick={handleSave}
                >
                  Save
                </Button>
              </>
            ) : (
              <>
                <Tooltip label="Edit manually">
                  <IconButton
                    aria-label="Edit"
                    icon={<FiEdit2 />}
                    size="sm"
                    variant="ghost"
                    onClick={handleEdit}
                  />
                </Tooltip>

                <Tooltip label="AI regenerate this section">
                  <IconButton
                    aria-label="Regenerate with AI"
                    icon={<FiRefreshCw />}
                    size="sm"
                    variant="ghost"
                    colorScheme="purple"
                    onClick={handleRegenerate}
                    isLoading={isRegenerating}
                  />
                </Tooltip>

                {!isAccepted && (
                  <Tooltip label="Accept this section">
                    <IconButton
                      aria-label="Accept"
                      icon={<FiCheck />}
                      size="sm"
                      variant="solid"
                      colorScheme="green"
                      onClick={handleAccept}
                    />
                  </Tooltip>
                )}

                {isAccepted && (
                  <Text fontSize="sm" color="green.600" fontWeight="medium">
                    Accepted
                  </Text>
                )}
              </>
            )}
          </HStack>
        </Box>
      </Collapse>
    </Box>
  );
};

export default MetadataBox;
