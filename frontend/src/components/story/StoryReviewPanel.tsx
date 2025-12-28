/**
 * StoryReviewPanel Component
 * Combined Review and Preview screen with metadata boxes on the left
 * and live story preview on the right.
 */
import React, { useState, useCallback, useMemo } from 'react';
import {
  Box,
  VStack,
  HStack,
  Grid,
  GridItem,
  Heading,
  Text,
  Button,
  Textarea,
  Input,
  FormControl,
  FormLabel,
  Select,
  IconButton,
  Tooltip,
  useToast,
  Divider,
} from '@chakra-ui/react';
import { FiRefreshCw, FiCheck, FiPlus, FiTrash2 } from 'react-icons/fi';
import { MetadataBox, MetadataBoxState } from './MetadataBox';
import { useStoryStore } from '../../store/storyStore';
import { useRegenerateStory, useRegenerateField } from '../../services/chatService';
import { StoryElements, Character, Setting, Plot } from '../../../../shared/types';

interface MetadataStates {
  characters: MetadataBoxState;
  setting: MetadataBoxState;
  plot: MetadataBoxState;
  moral: MetadataBoxState;
}

interface StoryReviewPanelProps {
  onRegenerate?: (changedFields: string[]) => Promise<void>;
  onFinalize?: () => void;
  isRegenerating?: boolean;
}

export const StoryReviewPanel: React.FC<StoryReviewPanelProps> = ({
  onRegenerate,
  onFinalize,
  isRegenerating = false,
}) => {
  const toast = useToast();
  const { currentStory, setCurrentStory } = useStoryStore();

  // Regeneration hooks
  const regenerateStory = useRegenerateStory();
  const regenerateField = useRegenerateField();

  // Metadata box states
  const [metadataStates, setMetadataStates] = useState<MetadataStates>({
    characters: 'unopened',
    setting: 'unopened',
    plot: 'unopened',
    moral: 'unopened',
  });

  // Track which fields have unsaved changes (need regeneration)
  const [changedFields, setChangedFields] = useState<Set<string>>(new Set());

  // Edit buffers for each section
  const [editBuffers, setEditBuffers] = useState<{
    characters?: Character[];
    setting?: Setting;
    plot?: Plot;
    moral?: string;
  }>({});

  // Check if all metadata is accepted
  const allAccepted = useMemo(() => {
    return Object.values(metadataStates).every((state) => state === 'accepted');
  }, [metadataStates]);

  // Check if regeneration is needed
  const needsRegeneration = changedFields.size > 0;

  // Can finalize when all accepted and no pending regeneration
  const canFinalize = allAccepted && !needsRegeneration;

  // Update metadata state for a specific field
  const updateMetadataState = useCallback(
    (field: keyof MetadataStates) => (state: MetadataBoxState) => {
      setMetadataStates((prev) => ({ ...prev, [field]: state }));
    },
    []
  );

  // Initialize edit buffer with current values
  const initEditBuffer = useCallback(
    (field: keyof MetadataStates) => {
      if (!currentStory?.storyElements) return;

      setEditBuffers((prev) => ({
        ...prev,
        [field]:
          field === 'moral'
            ? currentStory.storyElements.moral
            : currentStory.storyElements[field],
      }));
    },
    [currentStory]
  );

  // Save edited metadata
  const saveMetadata = useCallback(
    (field: keyof MetadataStates) => {
      if (!currentStory || !editBuffers[field]) return;

      const newElements = {
        ...currentStory.storyElements,
        [field]: editBuffers[field],
      };

      setCurrentStory({
        ...currentStory,
        storyElements: newElements,
      });

      // Mark field as changed (needs regeneration)
      setChangedFields((prev) => new Set([...prev, field]));

      toast({
        title: 'Changes saved',
        description: `${field.charAt(0).toUpperCase() + field.slice(1)} updated. Regenerate story to apply.`,
        status: 'info',
        duration: 3000,
      });
    },
    [currentStory, editBuffers, setCurrentStory, toast]
  );

  // Handle story regeneration
  const handleRegenerate = async () => {
    if (!currentStory?.storyText || !currentStory?.storyElements) {
      toast({
        title: 'No story to regenerate',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    try {
      toast({
        title: 'Regenerating story...',
        description: 'Updating story with your changes',
        status: 'info',
        duration: 2000,
      });

      await regenerateStory.mutateAsync({
        storyId: currentStory.id || 'draft',
        storyText: currentStory.storyText,
        metadata: currentStory.storyElements,
        changedFields: Array.from(changedFields),
      });

      setChangedFields(new Set());

      toast({
        title: 'Story regenerated!',
        description: 'Your story has been updated',
        status: 'success',
        duration: 3000,
      });

      // Also call the parent handler if provided
      if (onRegenerate) {
        await onRegenerate(Array.from(changedFields));
      }
    } catch (error: any) {
      toast({
        title: 'Regeneration failed',
        description: error.message || 'Please try again',
        status: 'error',
        duration: 5000,
      });
    }
  };

  // Handle individual field AI regeneration
  const handleFieldRegenerate = useCallback(
    async (field: keyof MetadataStates) => {
      if (!currentStory?.storyText || !currentStory?.storyElements) {
        toast({
          title: 'No story available',
          status: 'warning',
          duration: 3000,
        });
        return;
      }

      try {
        toast({
          title: 'AI Regenerating...',
          description: `Generating new ${field}`,
          status: 'info',
          duration: 2000,
        });

        await regenerateField.mutateAsync({
          storyText: currentStory.storyText,
          fieldName: field,
          currentMetadata: currentStory.storyElements,
        });

        // Re-init the edit buffer with new value
        initEditBuffer(field);

        toast({
          title: 'Regeneration complete',
          description: `New ${field} generated`,
          status: 'success',
          duration: 3000,
        });
      } catch (error: any) {
        toast({
          title: 'Regeneration failed',
          description: error.message || 'Please try again',
          status: 'error',
          duration: 5000,
        });
      }
    },
    [currentStory, regenerateField, initEditBuffer, toast]
  );

  // Render characters section
  const renderCharactersContent = () => {
    const characters = currentStory?.storyElements?.characters || [];
    return (
      <VStack align="stretch" spacing={3}>
        {characters.map((char, idx) => (
          <Box
            key={idx}
            p={3}
            bg="white"
            borderRadius="md"
            borderWidth="1px"
            borderColor="gray.200"
          >
            <Text fontWeight="bold" color="purple.700">
              {char.name}
            </Text>
            <Text fontSize="sm" color="gray.600">
              Role: {char.role}
            </Text>
            <Text fontSize="sm" mt={1}>
              {char.description}
            </Text>
          </Box>
        ))}
        {characters.length === 0 && (
          <Text color="gray.500" fontSize="sm">
            No characters extracted yet
          </Text>
        )}
      </VStack>
    );
  };

  // Render characters edit form
  const renderCharactersEdit = () => {
    const characters = editBuffers.characters || currentStory?.storyElements?.characters || [];

    const updateCharacter = (idx: number, updates: Partial<Character>) => {
      const newChars = [...characters];
      newChars[idx] = { ...newChars[idx], ...updates };
      setEditBuffers((prev) => ({ ...prev, characters: newChars }));
    };

    const addCharacter = () => {
      setEditBuffers((prev) => ({
        ...prev,
        characters: [...characters, { name: '', role: 'supporting', description: '' }],
      }));
    };

    const removeCharacter = (idx: number) => {
      setEditBuffers((prev) => ({
        ...prev,
        characters: characters.filter((_, i) => i !== idx),
      }));
    };

    return (
      <VStack align="stretch" spacing={4}>
        {characters.map((char, idx) => (
          <Box
            key={idx}
            p={3}
            bg="white"
            borderRadius="md"
            borderWidth="1px"
            borderColor="purple.200"
          >
            <HStack justify="space-between" mb={2}>
              <Text fontWeight="bold" fontSize="sm" color="purple.600">
                Character {idx + 1}
              </Text>
              <IconButton
                aria-label="Remove character"
                icon={<FiTrash2 />}
                size="xs"
                variant="ghost"
                colorScheme="red"
                onClick={() => removeCharacter(idx)}
              />
            </HStack>
            <VStack spacing={2}>
              <FormControl size="sm">
                <FormLabel fontSize="xs">Name</FormLabel>
                <Input
                  size="sm"
                  value={char.name}
                  onChange={(e) => updateCharacter(idx, { name: e.target.value })}
                />
              </FormControl>
              <FormControl size="sm">
                <FormLabel fontSize="xs">Role</FormLabel>
                <Select
                  size="sm"
                  value={char.role}
                  onChange={(e) => updateCharacter(idx, { role: e.target.value as Character['role'] })}
                >
                  <option value="main">Main Character</option>
                  <option value="antagonist">Antagonist</option>
                  <option value="supporting">Supporting</option>
                </Select>
              </FormControl>
              <FormControl size="sm">
                <FormLabel fontSize="xs">Description</FormLabel>
                <Textarea
                  size="sm"
                  rows={2}
                  value={char.description}
                  onChange={(e) => updateCharacter(idx, { description: e.target.value })}
                />
              </FormControl>
            </VStack>
          </Box>
        ))}
        <Button
          size="sm"
          variant="outline"
          leftIcon={<FiPlus />}
          onClick={addCharacter}
        >
          Add Character
        </Button>
      </VStack>
    );
  };

  // Render setting section
  const renderSettingContent = () => {
    const setting = currentStory?.storyElements?.setting;
    if (!setting) return <Text color="gray.500" fontSize="sm">No setting extracted yet</Text>;

    return (
      <VStack align="stretch" spacing={2}>
        <Box>
          <Text fontSize="xs" color="gray.500" fontWeight="medium">Time</Text>
          <Text>{setting.time || 'Not specified'}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color="gray.500" fontWeight="medium">Place</Text>
          <Text>{setting.place || 'Not specified'}</Text>
        </Box>
        <Box>
          <Text fontSize="xs" color="gray.500" fontWeight="medium">Atmosphere</Text>
          <Text>{setting.atmosphere || 'Not specified'}</Text>
        </Box>
      </VStack>
    );
  };

  // Render setting edit form
  const renderSettingEdit = () => {
    const setting = editBuffers.setting || currentStory?.storyElements?.setting || { time: '', place: '', atmosphere: '' };

    const updateSetting = (updates: Partial<Setting>) => {
      setEditBuffers((prev) => ({
        ...prev,
        setting: { ...setting, ...updates },
      }));
    };

    return (
      <VStack align="stretch" spacing={3}>
        <FormControl size="sm">
          <FormLabel fontSize="xs">Time</FormLabel>
          <Input
            size="sm"
            value={setting.time}
            onChange={(e) => updateSetting({ time: e.target.value })}
            placeholder="e.g., Once upon a time, long ago..."
          />
        </FormControl>
        <FormControl size="sm">
          <FormLabel fontSize="xs">Place</FormLabel>
          <Input
            size="sm"
            value={setting.place}
            onChange={(e) => updateSetting({ place: e.target.value })}
            placeholder="e.g., A magical forest..."
          />
        </FormControl>
        <FormControl size="sm">
          <FormLabel fontSize="xs">Atmosphere</FormLabel>
          <Textarea
            size="sm"
            rows={2}
            value={setting.atmosphere}
            onChange={(e) => updateSetting({ atmosphere: e.target.value })}
            placeholder="e.g., Warm, cozy, and full of wonder..."
          />
        </FormControl>
      </VStack>
    );
  };

  // Render plot section
  const renderPlotContent = () => {
    const plot = currentStory?.storyElements?.plot;
    if (!plot) return <Text color="gray.500" fontSize="sm">No plot extracted yet</Text>;

    return (
      <VStack align="stretch" spacing={3}>
        <Box>
          <Text fontSize="xs" color="gray.500" fontWeight="medium">Beginning</Text>
          <Text fontSize="sm">{plot.beginning || 'Not specified'}</Text>
        </Box>
        <Divider />
        <Box>
          <Text fontSize="xs" color="gray.500" fontWeight="medium">Middle</Text>
          <Text fontSize="sm">{plot.middle || 'Not specified'}</Text>
        </Box>
        <Divider />
        <Box>
          <Text fontSize="xs" color="gray.500" fontWeight="medium">End</Text>
          <Text fontSize="sm">{plot.end || 'Not specified'}</Text>
        </Box>
      </VStack>
    );
  };

  // Render plot edit form
  const renderPlotEdit = () => {
    const plot = editBuffers.plot || currentStory?.storyElements?.plot || { beginning: '', middle: '', end: '' };

    const updatePlot = (updates: Partial<Plot>) => {
      setEditBuffers((prev) => ({
        ...prev,
        plot: { ...plot, ...updates },
      }));
    };

    return (
      <VStack align="stretch" spacing={3}>
        <FormControl size="sm">
          <FormLabel fontSize="xs">Beginning</FormLabel>
          <Textarea
            size="sm"
            rows={3}
            value={plot.beginning}
            onChange={(e) => updatePlot({ beginning: e.target.value })}
            placeholder="How does the story begin?"
          />
        </FormControl>
        <FormControl size="sm">
          <FormLabel fontSize="xs">Middle</FormLabel>
          <Textarea
            size="sm"
            rows={3}
            value={plot.middle}
            onChange={(e) => updatePlot({ middle: e.target.value })}
            placeholder="What challenges do the characters face?"
          />
        </FormControl>
        <FormControl size="sm">
          <FormLabel fontSize="xs">End</FormLabel>
          <Textarea
            size="sm"
            rows={3}
            value={plot.end}
            onChange={(e) => updatePlot({ end: e.target.value })}
            placeholder="How does the story conclude?"
          />
        </FormControl>
      </VStack>
    );
  };

  // Render moral section
  const renderMoralContent = () => {
    const moral = currentStory?.storyElements?.moral;
    if (!moral) return <Text color="gray.500" fontSize="sm">No moral extracted yet</Text>;

    return <Text>{moral}</Text>;
  };

  // Render moral edit form
  const renderMoralEdit = () => {
    const moral = editBuffers.moral ?? currentStory?.storyElements?.moral ?? '';

    return (
      <FormControl>
        <FormLabel fontSize="xs">Lesson or Moral</FormLabel>
        <Textarea
          rows={3}
          value={moral}
          onChange={(e) => setEditBuffers((prev) => ({ ...prev, moral: e.target.value }))}
          placeholder="What lesson should children learn from this story?"
        />
      </FormControl>
    );
  };

  // Render formatted story preview
  const renderStoryPreview = () => {
    const title = currentStory?.title || 'Untitled Story';
    const storyText = currentStory?.storyText || 'No story content yet...';

    // Split into paragraphs for better formatting
    const paragraphs = storyText.split('\n\n').filter(Boolean);

    return (
      <Box
        bg="white"
        borderRadius="xl"
        borderWidth="1px"
        borderColor="gray.200"
        p={6}
        minH="500px"
        position="relative"
      >
        {/* Title */}
        <Heading
          as="h2"
          size="lg"
          textAlign="center"
          color="purple.700"
          mb={2}
        >
          {title}
        </Heading>

        <Divider my={4} />

        {/* Story Text */}
        <Box
          fontFamily="Georgia, serif"
          fontSize="md"
          lineHeight="1.8"
          color="gray.800"
        >
          {paragraphs.map((para, idx) => (
            <Text key={idx} mb={4} textIndent="2em">
              {para}
            </Text>
          ))}
        </Box>

        <Divider my={4} />

        {/* The End */}
        <Text textAlign="center" fontStyle="italic" color="purple.600">
          The End
        </Text>
      </Box>
    );
  };

  return (
    <Grid templateColumns={{ base: '1fr', lg: '400px 1fr' }} gap={6}>
      {/* Left Column: Metadata Boxes */}
      <GridItem>
        <VStack spacing={4} align="stretch">
          <Text fontSize="sm" color="gray.600" mb={2}>
            Review and accept each section. Edit manually or use AI to regenerate.
          </Text>

          {/* Characters */}
          <MetadataBox
            title="Characters"
            state={metadataStates.characters}
            onStateChange={updateMetadataState('characters')}
            onSave={() => saveMetadata('characters')}
            onCancel={() => setEditBuffers((prev) => ({ ...prev, characters: undefined }))}
            onRegenerate={() => handleFieldRegenerate('characters')}
            onAccept={() => {}}
            editContent={renderCharactersEdit()}
          >
            {renderCharactersContent()}
          </MetadataBox>

          {/* Setting */}
          <MetadataBox
            title="Setting"
            state={metadataStates.setting}
            onStateChange={updateMetadataState('setting')}
            onSave={() => saveMetadata('setting')}
            onCancel={() => setEditBuffers((prev) => ({ ...prev, setting: undefined }))}
            onRegenerate={() => handleFieldRegenerate('setting')}
            onAccept={() => {}}
            editContent={renderSettingEdit()}
          >
            {renderSettingContent()}
          </MetadataBox>

          {/* Plot */}
          <MetadataBox
            title="Plot"
            state={metadataStates.plot}
            onStateChange={updateMetadataState('plot')}
            onSave={() => saveMetadata('plot')}
            onCancel={() => setEditBuffers((prev) => ({ ...prev, plot: undefined }))}
            onRegenerate={() => handleFieldRegenerate('plot')}
            onAccept={() => {}}
            editContent={renderPlotEdit()}
          >
            {renderPlotContent()}
          </MetadataBox>

          {/* Moral */}
          <MetadataBox
            title="Moral"
            state={metadataStates.moral}
            onStateChange={updateMetadataState('moral')}
            onSave={() => saveMetadata('moral')}
            onCancel={() => setEditBuffers((prev) => ({ ...prev, moral: undefined }))}
            onRegenerate={() => handleFieldRegenerate('moral')}
            onAccept={() => {}}
            editContent={renderMoralEdit()}
          >
            {renderMoralContent()}
          </MetadataBox>
        </VStack>
      </GridItem>

      {/* Right Column: Story Preview */}
      <GridItem>
        <VStack spacing={4} align="stretch">
          {/* Regenerate Button */}
          <Box textAlign="center">
            <Tooltip
              label={
                needsRegeneration
                  ? 'Update the story with your metadata changes'
                  : 'Make changes to metadata to enable regeneration'
              }
            >
              <Button
                size="lg"
                colorScheme="purple"
                leftIcon={<FiRefreshCw />}
                onClick={handleRegenerate}
                isLoading={isRegenerating || regenerateStory.isPending}
                isDisabled={!needsRegeneration}
                w="full"
                maxW="300px"
              >
                Regenerate Story
              </Button>
            </Tooltip>
            {needsRegeneration && (
              <Text fontSize="xs" color="purple.600" mt={1}>
                {changedFields.size} section(s) modified
              </Text>
            )}
          </Box>

          {/* Story Preview */}
          {renderStoryPreview()}

          {/* Finalize Button */}
          {allAccepted && (
            <Box textAlign="center">
              <Tooltip
                label={
                  canFinalize
                    ? 'Lock the story and proceed to madlibization'
                    : 'Regenerate the story before finalizing'
                }
              >
                <Button
                  size="lg"
                  colorScheme="green"
                  leftIcon={<FiCheck />}
                  onClick={onFinalize}
                  isDisabled={!canFinalize}
                  w="full"
                  maxW="300px"
                >
                  Finalize Story
                </Button>
              </Tooltip>
              {!canFinalize && needsRegeneration && (
                <Text fontSize="xs" color="orange.600" mt={1}>
                  Please regenerate the story with your changes first
                </Text>
              )}
            </Box>
          )}

          {!allAccepted && (
            <Text fontSize="sm" color="gray.500" textAlign="center">
              Accept all metadata sections to enable finalization
            </Text>
          )}
        </VStack>
      </GridItem>
    </Grid>
  );
};

export default StoryReviewPanel;
