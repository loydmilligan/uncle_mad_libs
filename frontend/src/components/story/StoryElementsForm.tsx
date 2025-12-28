/**
 * Story Elements Form Component
 * Form for editing story elements (characters, setting, plot, moral)
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Button,
  IconButton,
  Text,
  Divider,
  Accordion,
  AccordionItem,
  AccordionButton,
  AccordionPanel,
  AccordionIcon,
  useToast,
  Select,
} from '@chakra-ui/react';
import { FiPlus, FiTrash2 } from 'react-icons/fi';
import { useStoryStore } from '../../store/storyStore';
import { Character, StoryElements } from '../../../../shared/types';

export interface StoryElementsFormProps {
  onSave?: () => void;
  readOnly?: boolean;
}

export const StoryElementsForm: React.FC<StoryElementsFormProps> = ({
  onSave,
  readOnly = false,
}) => {
  const toast = useToast();
  const { currentStory, updateStoryElements } = useStoryStore();

  if (!currentStory) {
    return (
      <Box p={4} textAlign="center">
        <Text color="gray.500">No story loaded</Text>
      </Box>
    );
  }

  // Ensure storyElements has proper structure with defaults
  const elements = currentStory.storyElements || {
    characters: [],
    setting: { time: '', place: '', atmosphere: '' },
    plot: { beginning: '', middle: '', end: '', climax: '' },
    moral: '',
    themes: [],
    style: 'narrative'
  };

  // Ensure all required fields exist
  if (!elements.characters) elements.characters = [];
  if (!elements.setting) elements.setting = { time: '', place: '', atmosphere: '' };
  if (!elements.plot) elements.plot = { beginning: '', middle: '', end: '', climax: '' };
  if (!elements.moral) elements.moral = '';
  if (!elements.themes) elements.themes = [];

  const handleCharacterChange = (index: number, field: keyof Character, value: string) => {
    const updatedCharacters = [...elements.characters];
    updatedCharacters[index] = {
      ...updatedCharacters[index],
      [field]: value,
    };

    updateStoryElements({ characters: updatedCharacters });
  };

  const handleAddCharacter = () => {
    const newCharacter: Character = {
      name: '',
      role: '',
      description: '',
      traits: [],
    };

    updateStoryElements({
      characters: [...elements.characters, newCharacter],
    });
  };

  const handleRemoveCharacter = (index: number) => {
    const updatedCharacters = elements.characters.filter((_, i) => i !== index);
    updateStoryElements({ characters: updatedCharacters });
  };

  const handleSettingChange = (field: string, value: string) => {
    updateStoryElements({
      setting: {
        ...elements.setting,
        [field]: value,
      },
    });
  };

  const handlePlotChange = (field: string, value: string) => {
    updateStoryElements({
      plot: {
        ...elements.plot,
        [field]: value,
      },
    });
  };

  const handleSave = () => {
    // Validate required fields
    if (!elements.characters.some(c => c.name)) {
      toast({
        title: 'Validation Error',
        description: 'Please add at least one character with a name',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    if (!elements.setting?.place) {
      toast({
        title: 'Validation Error',
        description: 'Please specify a setting',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    if (!elements.moral) {
      toast({
        title: 'Validation Error',
        description: 'Please specify a moral or lesson',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    onSave?.();
  };

  return (
    <VStack spacing={6} align="stretch">
      <Accordion allowMultiple defaultIndex={[0, 1, 2, 3]}>
        {/* Characters Section */}
        <AccordionItem>
          <h2>
            <AccordionButton>
              <Box flex="1" textAlign="left">
                <Text fontSize="lg" fontWeight="semibold">
                  Characters ({elements.characters.length})
                </Text>
              </Box>
              <AccordionIcon />
            </AccordionButton>
          </h2>
          <AccordionPanel pb={4}>
            <VStack spacing={4} align="stretch">
              {elements.characters.map((character, index) => (
                <Box
                  key={index}
                  p={4}
                  bg="gray.50"
                  borderRadius="md"
                  border="1px solid"
                  borderColor="gray.200"
                >
                  <HStack justify="space-between" mb={3}>
                    <Text fontWeight="semibold">Character {index + 1}</Text>
                    {!readOnly && (
                      <IconButton
                        aria-label="Remove character"
                        icon={<FiTrash2 />}
                        size="sm"
                        variant="ghost"
                        colorScheme="red"
                        onClick={() => handleRemoveCharacter(index)}
                      />
                    )}
                  </HStack>

                  <VStack spacing={3}>
                    <FormControl isRequired>
                      <FormLabel>Name</FormLabel>
                      <Input
                        value={character.name}
                        onChange={(e) =>
                          handleCharacterChange(index, 'name', e.target.value)
                        }
                        placeholder="Character name"
                        isReadOnly={readOnly}
                        bg="white"
                      />
                    </FormControl>

                    <FormControl>
                      <FormLabel>Role</FormLabel>
                      <Select
                        value={character.role || ''}
                        onChange={(e) =>
                          handleCharacterChange(index, 'role', e.target.value)
                        }
                        placeholder="Select role"
                        isDisabled={readOnly}
                        bg="white"
                      >
                        <option value="main">Main Character</option>
                        <option value="antagonist">Antagonist</option>
                        <option value="supporting">Supporting Character</option>
                      </Select>
                    </FormControl>

                    <FormControl>
                      <FormLabel>Description</FormLabel>
                      <Textarea
                        value={character.description || ''}
                        onChange={(e) =>
                          handleCharacterChange(index, 'description', e.target.value)
                        }
                        placeholder="Describe the character's appearance and personality"
                        isReadOnly={readOnly}
                        bg="white"
                        rows={2}
                      />
                    </FormControl>
                  </VStack>
                </Box>
              ))}

              {!readOnly && (
                <Button
                  leftIcon={<FiPlus />}
                  onClick={handleAddCharacter}
                  variant="outline"
                  colorScheme="brand"
                >
                  Add Character
                </Button>
              )}
            </VStack>
          </AccordionPanel>
        </AccordionItem>

        {/* Setting Section */}
        <AccordionItem>
          <h2>
            <AccordionButton>
              <Box flex="1" textAlign="left">
                <Text fontSize="lg" fontWeight="semibold">
                  Setting
                </Text>
              </Box>
              <AccordionIcon />
            </AccordionButton>
          </h2>
          <AccordionPanel pb={4}>
            <VStack spacing={3}>
              <FormControl isRequired>
                <FormLabel>Place</FormLabel>
                <Input
                  value={elements.setting?.place || ''}
                  onChange={(e) => handleSettingChange('place', e.target.value)}
                  placeholder="Where does the story take place?"
                  isReadOnly={readOnly}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Time Period</FormLabel>
                <Input
                  value={elements.setting?.time || ''}
                  onChange={(e) => handleSettingChange('time', e.target.value)}
                  placeholder="e.g., once upon a time, modern day, future"
                  isReadOnly={readOnly}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Atmosphere</FormLabel>
                <Textarea
                  value={elements.setting?.atmosphere || ''}
                  onChange={(e) => handleSettingChange('atmosphere', e.target.value)}
                  placeholder="Describe the setting atmosphere"
                  isReadOnly={readOnly}
                  rows={3}
                />
              </FormControl>
            </VStack>
          </AccordionPanel>
        </AccordionItem>

        {/* Plot Section */}
        <AccordionItem>
          <h2>
            <AccordionButton>
              <Box flex="1" textAlign="left">
                <Text fontSize="lg" fontWeight="semibold">
                  Plot Structure
                </Text>
              </Box>
              <AccordionIcon />
            </AccordionButton>
          </h2>
          <AccordionPanel pb={4}>
            <VStack spacing={3}>
              <FormControl>
                <FormLabel>Beginning</FormLabel>
                <Textarea
                  value={elements.plot?.beginning || ''}
                  onChange={(e) => handlePlotChange('beginning', e.target.value)}
                  placeholder="How does the story start?"
                  isReadOnly={readOnly}
                  rows={2}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Middle (Conflict)</FormLabel>
                <Textarea
                  value={elements.plot?.middle || ''}
                  onChange={(e) => handlePlotChange('middle', e.target.value)}
                  placeholder="What challenges or conflicts arise?"
                  isReadOnly={readOnly}
                  rows={2}
                />
              </FormControl>

              <FormControl>
                <FormLabel>End (Resolution)</FormLabel>
                <Textarea
                  value={elements.plot?.end || ''}
                  onChange={(e) => handlePlotChange('end', e.target.value)}
                  placeholder="How is the conflict resolved?"
                  isReadOnly={readOnly}
                  rows={2}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Climax</FormLabel>
                <Textarea
                  value={elements.plot?.climax || ''}
                  onChange={(e) => handlePlotChange('climax', e.target.value)}
                  placeholder="What is the most exciting or important moment?"
                  isReadOnly={readOnly}
                  rows={2}
                />
              </FormControl>
            </VStack>
          </AccordionPanel>
        </AccordionItem>

        {/* Moral & Themes Section */}
        <AccordionItem>
          <h2>
            <AccordionButton>
              <Box flex="1" textAlign="left">
                <Text fontSize="lg" fontWeight="semibold">
                  Moral & Themes
                </Text>
              </Box>
              <AccordionIcon />
            </AccordionButton>
          </h2>
          <AccordionPanel pb={4}>
            <VStack spacing={3}>
              <FormControl isRequired>
                <FormLabel>Moral or Lesson</FormLabel>
                <Textarea
                  value={elements.moral || ''}
                  onChange={(e) =>
                    updateStoryElements({ moral: e.target.value })
                  }
                  placeholder="What lesson should children learn from this story?"
                  isReadOnly={readOnly}
                  rows={2}
                />
              </FormControl>

              <FormControl>
                <FormLabel>Themes</FormLabel>
                <Input
                  value={elements.themes?.join(', ') || ''}
                  onChange={(e) =>
                    updateStoryElements({
                      themes: e.target.value.split(',').map(t => t.trim()).filter(Boolean),
                    })
                  }
                  placeholder="Enter themes separated by commas (e.g., friendship, courage, honesty)"
                  isReadOnly={readOnly}
                />
              </FormControl>
            </VStack>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>

      {!readOnly && onSave && (
        <>
          <Divider />
          <HStack justify="flex-end">
            <Button colorScheme="brand" onClick={handleSave}>
              Save Story Elements
            </Button>
          </HStack>
        </>
      )}
    </VStack>
  );
};

export default StoryElementsForm;
