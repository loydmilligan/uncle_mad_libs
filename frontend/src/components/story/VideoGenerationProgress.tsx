/**
 * Video Generation Progress Component
 * Shows real-time progress of AI video generation
 */
import React, { useEffect, useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Progress,
  Badge,
  Button,
  Spinner,
  Icon,
  useToast,
  useColorModeValue,
} from '@chakra-ui/react';
import {
  FiCheckCircle,
  FiAlertCircle,
  FiClock,
  FiRefreshCw,
} from 'react-icons/fi';
import {
  VideoStatusResponse,
  VideoGenerationStatus,
  getVideoStatusText,
  getVideoProgressColor,
} from '../../../../shared/types';
import { videoService } from '../../services/videoService';
import { useVideoStore } from '../../store/videoStore';

export interface VideoGenerationProgressProps {
  /** Video ID to track */
  videoId: string;
  /** Show video word/context */
  showContext?: boolean;
  /** Word being visualized */
  word?: string;
  /** Blank type */
  blankType?: string;
  /** Auto-start polling */
  autoStart?: boolean;
  /** Callback when video is ready */
  onComplete?: (status: VideoStatusResponse) => void;
  /** Callback on error */
  onError?: (error: string) => void;
  /** Show retry button on failure */
  showRetryButton?: boolean;
}

/**
 * Progress indicator for video generation
 */
export const VideoGenerationProgress: React.FC<VideoGenerationProgressProps> = ({
  videoId,
  showContext = true,
  word,
  blankType,
  autoStart = true,
  onComplete,
  onError,
  showRetryButton = true,
}) => {
  const toast = useToast();

  // Local state
  const [status, setStatus] = useState<VideoStatusResponse | null>(null);
  const [isPolling, setIsPolling] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Store
  const startPolling = useVideoStore((state) => state.startPolling);
  const stopPolling = useVideoStore((state) => state.stopPolling);
  const updateStatus = useVideoStore((state) => state.updateStatus);
  const setRetrying = useVideoStore((state) => state.setRetrying);

  // UI colors
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  // Start polling on mount
  useEffect(() => {
    if (autoStart && videoId) {
      startVideoPolling();
    }

    return () => {
      stopPolling(videoId);
    };
  }, [videoId, autoStart]);

  const startVideoPolling = async () => {
    setIsPolling(true);
    setError(null);
    startPolling(videoId);

    try {
      const finalStatus = await videoService.pollVideoStatus(
        videoId,
        (progressStatus) => {
          setStatus(progressStatus);
          updateStatus(videoId, progressStatus);
        },
        40, // 40 attempts
        15000 // 15 second intervals
      );

      setStatus(finalStatus);
      updateStatus(videoId, finalStatus);

      if (finalStatus.status === VideoGenerationStatus.COMPLETED) {
        stopPolling(videoId);
        onComplete?.(finalStatus);

        toast({
          title: 'Video Ready!',
          description: 'Your personalized cartoon is ready to watch!',
          status: 'success',
          duration: 5000,
          isClosable: true,
        });
      } else if (finalStatus.status === VideoGenerationStatus.FAILED) {
        stopPolling(videoId);
        const errorMsg = finalStatus.errorMessage || 'Video generation failed';
        setError(errorMsg);
        onError?.(errorMsg);

        toast({
          title: 'Video Generation Failed',
          description: errorMsg,
          status: 'error',
          duration: 5000,
          isClosable: true,
        });
      }
    } catch (err) {
      stopPolling(videoId);
      const errorMsg = err instanceof Error ? err.message : 'Polling timeout';
      setError(errorMsg);
      onError?.(errorMsg);

      toast({
        title: 'Error',
        description: 'Failed to check video status. Please try again.',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsPolling(false);
    }
  };

  const handleRetry = async () => {
    setRetrying(true);
    setError(null);

    try {
      const retryResponse = await videoService.retryVideo(videoId);

      toast({
        title: 'Retrying Video Generation',
        description: retryResponse.message,
        status: 'info',
        duration: 3000,
        isClosable: true,
      });

      // Start polling again
      startVideoPolling();
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Retry failed';
      setError(errorMsg);

      toast({
        title: 'Retry Failed',
        description: errorMsg,
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setRetrying(false);
    }
  };

  if (!status) {
    return (
      <Box
        p={6}
        bg={bgColor}
        borderRadius="lg"
        border="1px solid"
        borderColor={borderColor}
      >
        <HStack spacing={3}>
          <Spinner size="md" color="brand.500" />
          <Text>Loading video status...</Text>
        </HStack>
      </Box>
    );
  }

  const progressColor = getVideoProgressColor(status.status);
  const statusText = getVideoStatusText(status.status);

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
        <HStack justify="space-between">
          <HStack spacing={3}>
            {status.status === VideoGenerationStatus.COMPLETED && (
              <Icon as={FiCheckCircle} boxSize={6} color="green.500" />
            )}
            {status.status === VideoGenerationStatus.PROCESSING && (
              <Spinner size="md" color="blue.500" />
            )}
            {status.status === VideoGenerationStatus.FAILED && (
              <Icon as={FiAlertCircle} boxSize={6} color="red.500" />
            )}
            {status.status === VideoGenerationStatus.PENDING && (
              <Icon as={FiClock} boxSize={6} color="gray.500" />
            )}

            <Box>
              <Text fontWeight="semibold" fontSize="lg">
                {statusText}
              </Text>
              {showContext && word && (
                <Text fontSize="sm" color="gray.600">
                  Video for: <strong>{word}</strong>
                  {blankType && ` (${blankType})`}
                </Text>
              )}
            </Box>
          </HStack>

          <Badge colorScheme={progressColor} fontSize="md" px={3} py={1}>
            {status.status}
          </Badge>
        </HStack>

        {/* Progress Bar */}
        {status.status !== VideoGenerationStatus.FAILED && (
          <Box>
            <Progress
              value={status.progress}
              colorScheme={progressColor}
              size="lg"
              borderRadius="full"
              hasStripe
              isAnimated={status.status === VideoGenerationStatus.PROCESSING}
            />
            <HStack justify="space-between" mt={2}>
              <Text fontSize="sm" color="gray.600">
                {status.progress}% complete
              </Text>

              {status.estimatedCompletionSeconds !== undefined &&
                status.estimatedCompletionSeconds > 0 && (
                  <Text fontSize="sm" color="gray.600">
                    ~{Math.ceil(status.estimatedCompletionSeconds / 60)} min remaining
                  </Text>
                )}
            </HStack>
          </Box>
        )}

        {/* Error Message */}
        {error && (
          <Box
            p={3}
            bg="red.50"
            borderRadius="md"
            border="1px solid"
            borderColor="red.200"
          >
            <Text color="red.700" fontSize="sm">
              {error}
            </Text>
          </Box>
        )}

        {/* Processing Info */}
        {status.status === VideoGenerationStatus.PROCESSING &&
          status.processingDurationSeconds !== undefined && (
            <Text fontSize="sm" color="gray.600" textAlign="center">
              Processing for {Math.ceil(status.processingDurationSeconds / 60)} minutes
            </Text>
          )}

        {/* Retry Button */}
        {status.status === VideoGenerationStatus.FAILED && showRetryButton && (
          <Button
            leftIcon={<FiRefreshCw />}
            colorScheme="brand"
            onClick={handleRetry}
            isLoading={isPolling}
          >
            Retry Video Generation
          </Button>
        )}

        {/* Success Message */}
        {status.status === VideoGenerationStatus.COMPLETED && (
          <Box
            p={3}
            bg="green.50"
            borderRadius="md"
            border="1px solid"
            borderColor="green.200"
          >
            <Text color="green.700" fontSize="sm" textAlign="center">
              Your personalized cartoon is ready! Click below to watch it.
            </Text>
          </Box>
        )}
      </VStack>
    </Box>
  );
};

export default VideoGenerationProgress;
