/**
 * Story Creation Steps Component
 * Visual step indicator showing progress through the story creation workflow
 */
import React from 'react';
import {
  Box,
  HStack,
  VStack,
  Text,
  Circle,
  useColorModeValue,
  Flex,
} from '@chakra-ui/react';
import { FiMessageCircle, FiEdit3, FiEye } from 'react-icons/fi';

export interface StoryCreationStep {
  number: number;
  title: string;
  description: string;
  icon: React.ElementType;
  status: 'completed' | 'current' | 'upcoming';
}

export interface StoryCreationStepsProps {
  currentStep: number;
  totalSteps?: 2 | 3;
}

// Step configurations for different workflows
const twoStepConfig: Omit<StoryCreationStep, 'status'>[] = [
  {
    number: 1,
    title: 'Chat with AI',
    description: 'Describe your story idea',
    icon: FiMessageCircle,
  },
  {
    number: 2,
    title: 'Review & Finalize',
    description: 'Edit and finalize story',
    icon: FiEdit3,
  },
];

const threeStepConfig: Omit<StoryCreationStep, 'status'>[] = [
  {
    number: 1,
    title: 'Chat with AI',
    description: 'Describe your story idea',
    icon: FiMessageCircle,
  },
  {
    number: 2,
    title: 'Review Elements',
    description: 'Edit story components',
    icon: FiEdit3,
  },
  {
    number: 3,
    title: 'Preview',
    description: 'See final story',
    icon: FiEye,
  },
];

export const StoryCreationSteps: React.FC<StoryCreationStepsProps> = ({
  currentStep,
  totalSteps = 3,
}) => {
  const steps = totalSteps === 2 ? twoStepConfig : threeStepConfig;

  const completedColor = useColorModeValue('green.500', 'green.300');
  const currentColor = useColorModeValue('blue.500', 'blue.300');
  const upcomingColor = useColorModeValue('gray.300', 'gray.600');
  const lineColor = useColorModeValue('gray.200', 'gray.700');

  const getStepStatus = (stepNumber: number): StoryCreationStep['status'] => {
    if (stepNumber < currentStep) return 'completed';
    if (stepNumber === currentStep) return 'current';
    return 'upcoming';
  };

  const getStepColor = (status: StoryCreationStep['status']) => {
    switch (status) {
      case 'completed':
        return completedColor;
      case 'current':
        return currentColor;
      case 'upcoming':
        return upcomingColor;
    }
  };

  return (
    <Box w="full" py={6} px={4}>
      <HStack spacing={0} justify="space-between" position="relative">
        {/* Connection lines */}
        <Box
          position="absolute"
          top="20px"
          left="10%"
          right="10%"
          height="2px"
          bg={lineColor}
          zIndex={0}
        />

        {steps.map((step, index) => {
          const status = getStepStatus(step.number);
          const color = getStepColor(status);
          const Icon = step.icon;

          return (
            <VStack
              key={step.number}
              spacing={2}
              flex={1}
              zIndex={1}
              position="relative"
            >
              {/* Step circle with icon */}
              <Circle
                size="40px"
                bg={status === 'current' ? color : 'white'}
                borderWidth={status === 'upcoming' ? 2 : 3}
                borderColor={color}
                color={status === 'current' ? 'white' : color}
                animation={status === 'current' ? 'pulse 2s ease-in-out infinite' : undefined}
                sx={{
                  '@keyframes pulse': {
                    '0%, 100%': {
                      boxShadow: `0 0 0 0 ${color}40`,
                    },
                    '50%': {
                      boxShadow: `0 0 0 10px ${color}00`,
                    },
                  },
                }}
              >
                <Icon size={20} />
              </Circle>

              {/* Step title and description */}
              <VStack spacing={0} textAlign="center">
                <Text
                  fontSize="sm"
                  fontWeight={status === 'current' ? 'bold' : 'medium'}
                  color={status === 'upcoming' ? 'gray.500' : 'inherit'}
                >
                  {step.title}
                </Text>
                <Text
                  fontSize="xs"
                  color={status === 'upcoming' ? 'gray.400' : 'gray.600'}
                >
                  {step.description}
                </Text>
              </VStack>

              {/* Step number badge (for completed steps) */}
              {status === 'completed' && (
                <Box
                  position="absolute"
                  top="-2px"
                  right="calc(50% - 20px)"
                  bg={completedColor}
                  borderRadius="full"
                  p={1}
                >
                  <Text fontSize="xs" color="white" fontWeight="bold">
                    ✓
                  </Text>
                </Box>
              )}
            </VStack>
          );
        })}
      </HStack>
    </Box>
  );
};

export default StoryCreationSteps;
