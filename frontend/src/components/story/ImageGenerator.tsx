/**
 * Image Generator Component
 * AI-powered transition image generation for storybooks
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Textarea,
  Select,
  Image,
  FormControl,
  FormLabel,
  FormHelperText,
  Progress,
  Alert,
  AlertIcon,
  AlertDescription,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { FiImage, FiRefreshCw, FiCheck } from 'react-icons/fi';
import { useGenerateImage } from '../../services/storybookService';

export interface ImageGeneratorProps {
  /** Current storybook ID */
  storybookId: string;
  /** Position in timeline for the image */
  position: number;
  /** Callback when image is generated successfully */
  onImageGenerated?: (assetId: string, assetUrl: string) => void;
  /** Whether generation is in progress */
  isGenerating?: boolean;
}

const IMAGE_STYLES = [
  { value: 'cartoon', label: 'Cartoon (Default)' },
  { value: 'realistic', label: 'Realistic' },
  { value: 'watercolor', label: 'Watercolor' },
  { value: 'sketch', label: 'Sketch' },
  { value: 'digital-art', label: 'Digital Art' },
  { value: 'comic-book', label: 'Comic Book' },
] as const;

export const ImageGenerator: React.FC<ImageGeneratorProps> = ({
  storybookId,
  position,
  onImageGenerated,
  isGenerating = false,
}) => {
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('cartoon');
  const [generatedImageUrl, setGeneratedImageUrl] = useState<string | null>(null);

  const toast = useToast();
  const generateImageMutation = useGenerateImage();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast({
        title: 'Prompt required',
        description: 'Please enter a description for the image',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    try {
      const response = await generateImageMutation.mutateAsync({
        storybookId,
        data: {
          prompt: prompt.trim(),
          position,
          style,
        },
      });

      setGeneratedImageUrl(response.asset_url);

      toast({
        title: 'Image generated',
        description: 'Your transition image is ready!',
        status: 'success',
        duration: 3000,
      });

      onImageGenerated?.(response.asset_id, response.asset_url);
    } catch (error) {
      toast({
        title: 'Generation failed',
        description: error instanceof Error ? error.message : 'Failed to generate image',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleRegenerateWithNewPrompt = () => {
    setGeneratedImageUrl(null);
    setPrompt('');
  };

  const isLoading = generateImageMutation.isPending || isGenerating;

  return (
    <Box
      bg={bgColor}
      border="1px"
      borderColor={borderColor}
      borderRadius="md"
      p={4}
    >
      <VStack spacing={4} align="stretch">
        <HStack>
          <FiImage />
          <Text fontWeight="bold">Generate Transition Image</Text>
        </HStack>

        {/* Generated Image Preview */}
        {generatedImageUrl && (
          <Box>
            <Image
              src={generatedImageUrl}
              alt="Generated image"
              borderRadius="md"
              maxH="300px"
              objectFit="contain"
              border="1px"
              borderColor={borderColor}
            />
            <HStack mt={2} justify="space-between">
              <Text fontSize="sm" color="green.500">
                <FiCheck style={{ display: 'inline', marginRight: '4px' }} />
                Image generated successfully
              </Text>
              <Button
                size="sm"
                leftIcon={<FiRefreshCw />}
                onClick={handleRegenerateWithNewPrompt}
                isDisabled={isLoading}
              >
                Generate New
              </Button>
            </HStack>
          </Box>
        )}

        {/* Generation Form */}
        {!generatedImageUrl && (
          <>
            <FormControl>
              <FormLabel>Image Description</FormLabel>
              <Textarea
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe the transition scene... (e.g., 'A magical forest with sparkles and butterflies')"
                rows={4}
                isDisabled={isLoading}
              />
              <FormHelperText>
                Describe what you want to see in this transition image. Be specific about
                characters, settings, mood, and colors.
              </FormHelperText>
            </FormControl>

            <FormControl>
              <FormLabel>Art Style</FormLabel>
              <Select
                value={style}
                onChange={(e) => setStyle(e.target.value)}
                isDisabled={isLoading}
              >
                {IMAGE_STYLES.map((styleOption) => (
                  <option key={styleOption.value} value={styleOption.value}>
                    {styleOption.label}
                  </option>
                ))}
              </Select>
              <FormHelperText>
                Choose an artistic style for the image. Cartoon style works best for children's
                stories.
              </FormHelperText>
            </FormControl>

            {isLoading && (
              <Box>
                <Progress size="sm" isIndeterminate colorScheme="blue" mb={2} />
                <Text fontSize="sm" color="gray.500" textAlign="center">
                  Generating image with AI... This may take 10-30 seconds
                </Text>
              </Box>
            )}

            <Alert status="info" fontSize="sm">
              <AlertIcon />
              <AlertDescription>
                AI-generated images work best with clear, detailed descriptions. Mention specific
                elements, colors, and mood.
              </AlertDescription>
            </Alert>

            <Button
              colorScheme="blue"
              leftIcon={<FiImage />}
              onClick={handleGenerate}
              isLoading={isLoading}
              loadingText="Generating..."
              isDisabled={!prompt.trim() || isLoading}
              size="lg"
            >
              Generate Image
            </Button>
          </>
        )}
      </VStack>
    </Box>
  );
};
