/**
 * Story Preview Component
 * Displays formatted story with elements summary
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Heading,
  Divider,
  Badge,
  Wrap,
  WrapItem,
  useColorModeValue,
} from '@chakra-ui/react';
import { useStoryStore } from '../../store/storyStore';
import { StoryType, StoryStatus } from '../../../../shared/types';

export interface StoryPreviewProps {
  showElements?: boolean;
  showMetadata?: boolean;
}

export const StoryPreview: React.FC<StoryPreviewProps> = ({
  showElements = true,
  showMetadata = true,
}) => {
  const { currentStory } = useStoryStore();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  if (!currentStory) {
    return (
      <Box p={8} textAlign="center">
        <Text color="gray.500" fontSize="lg">
          No story to preview
        </Text>
        <Text color="gray.400" fontSize="sm" mt={2}>
          Generate a story using the AI chat to see it here
        </Text>
      </Box>
    );
  }

  const { title, storyText, storyElements, storyType, status } = currentStory;

  return (
    <VStack spacing={6} align="stretch">
      {/* Metadata */}
      {showMetadata && (
        <Box>
          <HStack spacing={3} mb={2}>
            <Badge colorScheme="purple" fontSize="sm" px={3} py={1}>
              {storyType.replace('_', ' ').toUpperCase()}
            </Badge>
            <Badge
              colorScheme={
                status === StoryStatus.DRAFT
                  ? 'gray'
                  : status === StoryStatus.FINALIZED
                  ? 'green'
                  : 'blue'
              }
              fontSize="sm"
              px={3}
              py={1}
            >
              {status}
            </Badge>
          </HStack>
          <Heading size="lg">{title}</Heading>
        </Box>
      )}

      {/* Story Text */}
      <Box
        p={6}
        bg={bgColor}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
      >
        <Text
          fontSize="md"
          lineHeight="1.8"
          whiteSpace="pre-wrap"
          fontFamily="serif"
        >
          {storyText}
        </Text>
      </Box>

      {/* Story Elements Summary */}
      {showElements && storyElements && (
        <>
          <Divider />

          <VStack spacing={4} align="stretch">
            <Heading size="md">Story Elements</Heading>

            {/* Characters */}
            {storyElements.characters && storyElements.characters.length > 0 && (
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Characters:
                </Text>
                <VStack align="start" spacing={2} pl={4}>
                  {storyElements.characters.map((character, index) => (
                    <Box key={index}>
                      <Text fontWeight="medium">{character.name}</Text>
                      {character.role && (
                        <Text fontSize="sm" color="gray.600">
                          Role: {character.role}
                        </Text>
                      )}
                      {character.description && (
                        <Text fontSize="sm" color="gray.600">
                          {character.description}
                        </Text>
                      )}
                    </Box>
                  ))}
                </VStack>
              </Box>
            )}

            {/* Setting */}
            {storyElements.setting && (
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Setting:
                </Text>
                <VStack align="start" spacing={1} pl={4}>
                  {storyElements.setting.place && (
                    <Text fontSize="sm">
                      <strong>Place:</strong> {storyElements.setting.place}
                    </Text>
                  )}
                  {storyElements.setting.timePeriod && (
                    <Text fontSize="sm">
                      <strong>Time:</strong> {storyElements.setting.timePeriod}
                    </Text>
                  )}
                  {storyElements.setting.description && (
                    <Text fontSize="sm" color="gray.600">
                      {storyElements.setting.description}
                    </Text>
                  )}
                </VStack>
              </Box>
            )}

            {/* Plot */}
            {storyElements.plot && (
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Plot Structure:
                </Text>
                <VStack align="start" spacing={2} pl={4}>
                  {storyElements.plot.beginning && (
                    <Box>
                      <Text fontSize="sm" fontWeight="medium">
                        Beginning:
                      </Text>
                      <Text fontSize="sm" color="gray.600">
                        {storyElements.plot.beginning}
                      </Text>
                    </Box>
                  )}
                  {storyElements.plot.middle && (
                    <Box>
                      <Text fontSize="sm" fontWeight="medium">
                        Middle:
                      </Text>
                      <Text fontSize="sm" color="gray.600">
                        {storyElements.plot.middle}
                      </Text>
                    </Box>
                  )}
                  {storyElements.plot.climax && (
                    <Box>
                      <Text fontSize="sm" fontWeight="medium">
                        Climax:
                      </Text>
                      <Text fontSize="sm" color="gray.600">
                        {storyElements.plot.climax}
                      </Text>
                    </Box>
                  )}
                  {storyElements.plot.end && (
                    <Box>
                      <Text fontSize="sm" fontWeight="medium">
                        End:
                      </Text>
                      <Text fontSize="sm" color="gray.600">
                        {storyElements.plot.end}
                      </Text>
                    </Box>
                  )}
                </VStack>
              </Box>
            )}

            {/* Moral */}
            {storyElements.moral && (
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Moral/Lesson:
                </Text>
                <Text fontSize="sm" pl={4} color="gray.700">
                  {storyElements.moral}
                </Text>
              </Box>
            )}

            {/* Themes */}
            {storyElements.themes && storyElements.themes.length > 0 && (
              <Box>
                <Text fontWeight="semibold" mb={2}>
                  Themes:
                </Text>
                <Wrap pl={4}>
                  {storyElements.themes.map((theme, index) => (
                    <WrapItem key={index}>
                      <Badge colorScheme="blue" variant="subtle">
                        {theme}
                      </Badge>
                    </WrapItem>
                  ))}
                </Wrap>
              </Box>
            )}
          </VStack>
        </>
      )}
    </VStack>
  );
};

export default StoryPreview;
