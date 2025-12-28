/**
 * MadLib Editor Component
 * Main editor for reviewing and editing AI-suggested blanks
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Button,
  Text,
  Heading,
  Badge,
  useColorModeValue,
  useToast,
  Divider,
  Spinner,
} from '@chakra-ui/react';
import { FiSave, FiCheck } from 'react-icons/fi';
import { useMadLibStore } from '../../store/madlibStore';
import { useUpdateBlanks } from '../../services/madlibService';
import { BlankType, BlankCreateRequest } from '../../../../shared/types';

export interface MadlibEditorProps {
  madlibId: string;
  onSaveSuccess?: () => void;
  onSubmitSuccess?: () => void;
}

export const MadlibEditor: React.FC<MadlibEditorProps> = ({
  madlibId,
  onSaveSuccess,
  onSubmitSuccess,
}) => {
  const toast = useToast();
  const {
    selectedBlanks,
    isSaving,
    currentMadLib,
  } = useMadLibStore();

  const updateBlanks = useUpdateBlanks();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const handleSaveBlanks = async () => {
    if (selectedBlanks.length < 3) {
      toast({
        title: 'Not enough blanks',
        description: 'Please select at least 3 blanks before saving.',
        status: 'warning',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      // Convert selected blanks to the format expected by the API
      // Using the new verified position format with charStart/charEnd
      const blanksData: BlankCreateRequest[] = selectedBlanks.map((blank) => ({
        positionInStory: blank.charStart,  // Use character position
        originalWord: blank.originalWord,
        blankType: blank.blankType as BlankType,
        referenceWord: blank.referenceWord,
        referencePosition: blank.referenceWordIndex,
        contextBefore: blank.contextBefore || '',
        contextAfter: blank.contextAfter || '',
      }));

      await updateBlanks.mutateAsync({
        madlibId,
        data: { blanks: blanksData },
      });

      toast({
        title: 'Blanks saved',
        description: `Successfully saved ${selectedBlanks.length} blanks.`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      if (onSaveSuccess) {
        onSaveSuccess();
      }
    } catch (error) {
      toast({
        title: 'Failed to save blanks',
        description: error instanceof Error ? error.message : 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  const canSave = selectedBlanks.length >= 3 && !isSaving;

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
    >
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between" align="start">
          <VStack align="start" spacing={1}>
            <Heading size="md">Mad Lib Editor</Heading>
            <Text fontSize="sm" color="gray.600">
              Review and edit the AI-suggested blanks for your mad lib
            </Text>
          </VStack>

          <Badge
            colorScheme={selectedBlanks.length >= 3 ? 'green' : 'orange'}
            fontSize="lg"
            px={3}
            py={1}
          >
            {selectedBlanks.length} blanks selected
          </Badge>
        </HStack>

        <Divider />

        {/* Stats Summary */}
        <HStack spacing={6}>
          <Box>
            <Text fontSize="sm" color="gray.600">
              Minimum Required
            </Text>
            <Text fontSize="2xl" fontWeight="bold">
              3
            </Text>
          </Box>

          <Box>
            <Text fontSize="sm" color="gray.600">
              Currently Selected
            </Text>
            <Text fontSize="2xl" fontWeight="bold" color="brand.500">
              {selectedBlanks.length}
            </Text>
          </Box>

          {currentMadLib && (
            <Box>
              <Text fontSize="sm" color="gray.600">
                Total in Mad Lib
              </Text>
              <Text fontSize="2xl" fontWeight="bold">
                {currentMadLib.totalBlanks}
              </Text>
            </Box>
          )}
        </HStack>

        <Divider />

        {/* Guidance Text */}
        {selectedBlanks.length < 3 && (
          <Box p={4} bg="orange.50" borderRadius="md" borderLeft="4px solid" borderColor="orange.400">
            <Text color="orange.800" fontSize="sm">
              <strong>Note:</strong> You need to select at least 3 blanks to create a mad lib.
              Review the suggestions below and select the blanks you'd like to include.
            </Text>
          </Box>
        )}

        {selectedBlanks.length >= 3 && (
          <Box p={4} bg="green.50" borderRadius="md" borderLeft="4px solid" borderColor="green.400">
            <Text color="green.800" fontSize="sm">
              <strong>Ready to save!</strong> You've selected {selectedBlanks.length} blanks.
              Click "Save Blanks" below to save your changes.
            </Text>
          </Box>
        )}

        {/* Action Buttons */}
        <HStack spacing={3} pt={4}>
          <Button
            leftIcon={isSaving ? <Spinner size="sm" /> : <FiSave />}
            colorScheme="brand"
            size="lg"
            onClick={handleSaveBlanks}
            isDisabled={!canSave}
            isLoading={isSaving}
            flex={1}
          >
            Save Blanks
          </Button>

          {currentMadLib?.status === 'draft' && selectedBlanks.length >= 3 && (
            <Button
              leftIcon={<FiCheck />}
              colorScheme="green"
              size="lg"
              onClick={onSubmitSuccess}
              isDisabled={isSaving}
              flex={1}
              minW="200px"
              whiteSpace="nowrap"
            >
              Submit to Libbers
            </Button>
          )}
        </HStack>
      </VStack>
    </Box>
  );
};

export default MadlibEditor;
