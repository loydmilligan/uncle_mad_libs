/**
 * TTS Generator Component
 * Text-to-speech narration generation for storybooks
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
  FormControl,
  FormLabel,
  FormHelperText,
  Progress,
  Alert,
  AlertIcon,
  AlertDescription,
  IconButton,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { FiVolume2, FiPlay, FiPause, FiCheck, FiRefreshCw } from 'react-icons/fi';
import { useGenerateNarration } from '../../services/storybookService';
import { TTSConfig } from '../../../../shared/types';

export interface TTSGeneratorProps {
  /** Current storybook ID */
  storybookId: string;
  /** Callback when narration is generated successfully */
  onNarrationGenerated?: (narrationUrl: string, duration: number) => void;
  /** Whether generation is in progress */
  isGenerating?: boolean;
}

const TTS_SERVICES = [
  { value: 'elevenlabs', label: 'ElevenLabs (Best Quality)' },
  { value: 'azure', label: 'Azure TTS' },
  { value: 'google', label: 'Google TTS' },
] as const;

const VOICE_OPTIONS: Record<string, Array<{ value: string; label: string }>> = {
  elevenlabs: [
    { value: 'rachel', label: 'Rachel (Warm, Female)' },
    { value: 'josh', label: 'Josh (Deep, Male)' },
    { value: 'bella', label: 'Bella (Energetic, Female)' },
    { value: 'antoni', label: 'Antoni (Friendly, Male)' },
  ],
  azure: [
    { value: 'en-US-AriaNeural', label: 'Aria (Female, US)' },
    { value: 'en-US-GuyNeural', label: 'Guy (Male, US)' },
    { value: 'en-GB-LibbyNeural', label: 'Libby (Female, UK)' },
    { value: 'en-GB-RyanNeural', label: 'Ryan (Male, UK)' },
  ],
  google: [
    { value: 'en-US-Wavenet-A', label: 'Wavenet A (Female)' },
    { value: 'en-US-Wavenet-B', label: 'Wavenet B (Male)' },
    { value: 'en-US-Wavenet-C', label: 'Wavenet C (Female)' },
    { value: 'en-US-Wavenet-D', label: 'Wavenet D (Male)' },
  ],
};

export const TTSGenerator: React.FC<TTSGeneratorProps> = ({
  storybookId,
  onNarrationGenerated,
  isGenerating = false,
}) => {
  const [text, setText] = useState('');
  const [service, setService] = useState<'elevenlabs' | 'azure' | 'google'>('elevenlabs');
  const [voiceId, setVoiceId] = useState('rachel');
  const [generatedNarrationUrl, setGeneratedNarrationUrl] = useState<string | null>(null);
  const [generatedDuration, setGeneratedDuration] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = React.useRef<HTMLAudioElement | null>(null);

  const toast = useToast();
  const generateNarrationMutation = useGenerateNarration();

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const handleGenerate = async () => {
    if (!text.trim()) {
      toast({
        title: 'Text required',
        description: 'Please enter text to convert to speech',
        status: 'warning',
        duration: 3000,
      });
      return;
    }

    try {
      const ttsConfig: TTSConfig = {
        service,
        voice_id: voiceId,
        settings: {
          stability: 0.5,
          similarity_boost: 0.75,
        },
      };

      const response = await generateNarrationMutation.mutateAsync({
        storybookId,
        data: {
          text: text.trim(),
          tts_config: ttsConfig,
        },
      });

      setGeneratedNarrationUrl(response.narration_url);
      setGeneratedDuration(response.narration_duration);

      toast({
        title: 'Narration generated',
        description: 'Your TTS narration is ready!',
        status: 'success',
        duration: 3000,
      });

      onNarrationGenerated?.(response.narration_url, response.narration_duration);
    } catch (error) {
      toast({
        title: 'Generation failed',
        description: error instanceof Error ? error.message : 'Failed to generate narration',
        status: 'error',
        duration: 5000,
      });
    }
  };

  const handleServiceChange = (newService: 'elevenlabs' | 'azure' | 'google') => {
    setService(newService);
    setVoiceId(VOICE_OPTIONS[newService][0].value);
  };

  const handlePlay = () => {
    if (audioRef.current) {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  const handlePause = () => {
    if (audioRef.current) {
      audioRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleRegenerateWithNewText = () => {
    setGeneratedNarrationUrl(null);
    setGeneratedDuration(0);
    setText('');
  };

  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const isLoading = generateNarrationMutation.isPending || isGenerating;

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
          <FiVolume2 />
          <Text fontWeight="bold">Generate TTS Narration</Text>
        </HStack>

        {/* Generated Narration Player */}
        {generatedNarrationUrl && (
          <Box>
            <HStack
              bg={bgColor}
              border="1px"
              borderColor={borderColor}
              borderRadius="md"
              p={3}
              justify="space-between"
            >
              <HStack spacing={2}>
                <IconButton
                  aria-label={isPlaying ? 'Pause' : 'Play'}
                  icon={isPlaying ? <FiPause /> : <FiPlay />}
                  onClick={isPlaying ? handlePause : handlePlay}
                  colorScheme="blue"
                  size="sm"
                />
                <VStack align="start" spacing={0}>
                  <HStack>
                    <FiCheck color="green" />
                    <Text fontSize="sm" fontWeight="bold">
                      Narration ready
                    </Text>
                  </HStack>
                  <Text fontSize="xs" color="gray.500">
                    Duration: {formatDuration(generatedDuration)}
                  </Text>
                </VStack>
              </HStack>
              <Button
                size="sm"
                leftIcon={<FiRefreshCw />}
                onClick={handleRegenerateWithNewText}
                isDisabled={isLoading}
              >
                Generate New
              </Button>
            </HStack>

            <audio
              ref={audioRef}
              src={generatedNarrationUrl}
              onEnded={() => setIsPlaying(false)}
              style={{ display: 'none' }}
            />
          </Box>
        )}

        {/* Generation Form */}
        {!generatedNarrationUrl && (
          <>
            <FormControl>
              <FormLabel>Narration Text</FormLabel>
              <Textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Enter the text you want to convert to speech... (e.g., 'Once upon a time, in a magical forest...')"
                rows={6}
                isDisabled={isLoading}
              />
              <FormHelperText>
                Enter the complete narration text for your storybook. The AI will generate natural
                speech.
              </FormHelperText>
            </FormControl>

            <FormControl>
              <FormLabel>TTS Service</FormLabel>
              <Select
                value={service}
                onChange={(e) =>
                  handleServiceChange(e.target.value as 'elevenlabs' | 'azure' | 'google')
                }
                isDisabled={isLoading}
              >
                {TTS_SERVICES.map((svc) => (
                  <option key={svc.value} value={svc.value}>
                    {svc.label}
                  </option>
                ))}
              </Select>
              <FormHelperText>
                ElevenLabs provides the most natural and expressive voices for storytelling.
              </FormHelperText>
            </FormControl>

            <FormControl>
              <FormLabel>Voice</FormLabel>
              <Select
                value={voiceId}
                onChange={(e) => setVoiceId(e.target.value)}
                isDisabled={isLoading}
              >
                {VOICE_OPTIONS[service].map((voice) => (
                  <option key={voice.value} value={voice.value}>
                    {voice.label}
                  </option>
                ))}
              </Select>
              <FormHelperText>
                Choose a voice that matches your story's mood and audience.
              </FormHelperText>
            </FormControl>

            {isLoading && (
              <Box>
                <Progress size="sm" isIndeterminate colorScheme="blue" mb={2} />
                <Text fontSize="sm" color="gray.500" textAlign="center">
                  Generating narration... This may take 10-60 seconds depending on text length
                </Text>
              </Box>
            )}

            <Alert status="info" fontSize="sm">
              <AlertIcon />
              <AlertDescription>
                TTS generation works best with clear, well-punctuated text. Use periods, commas, and
                exclamation marks to control pacing and emotion.
              </AlertDescription>
            </Alert>

            <Button
              colorScheme="blue"
              leftIcon={<FiVolume2 />}
              onClick={handleGenerate}
              isLoading={isLoading}
              loadingText="Generating..."
              isDisabled={!text.trim() || isLoading}
              size="lg"
            >
              Generate Narration
            </Button>
          </>
        )}
      </VStack>
    </Box>
  );
};
