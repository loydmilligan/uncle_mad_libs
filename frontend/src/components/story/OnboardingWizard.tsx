/**
 * Onboarding Wizard Component
 * Interactive tutorial that guides users through the story creation workflow
 */
import React, { useState, useEffect } from 'react';
import {
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  Button,
  VStack,
  Text,
  Box,
  HStack,
  Icon,
  useColorModeValue,
  Flex,
  Badge,
} from '@chakra-ui/react';
import {
  FiMessageCircle,
  FiEdit3,
  FiEye,
  FiArrowRight,
  FiCheck,
  FiX,
} from 'react-icons/fi';

export interface OnboardingWizardProps {
  isOpen: boolean;
  onClose: () => void;
  currentStep: number;
  onStepComplete?: (step: number) => void;
}

interface WizardStep {
  title: string;
  description: string;
  icon: React.ElementType;
  color: string;
  instructions: string[];
  tips?: string;
}

const wizardSteps: WizardStep[] = [
  {
    title: 'Welcome to Story Creator!',
    description: 'Create amazing stories for children with AI assistance',
    icon: FiMessageCircle,
    color: 'blue',
    instructions: [
      'This wizard will guide you through creating a story in 3 simple steps',
      'You can return to this guide anytime by clicking the "?" button',
      "Let's get started!",
    ],
  },
  {
    title: 'Step 1: Chat with AI',
    description: 'Tell the AI about your story idea',
    icon: FiMessageCircle,
    color: 'blue',
    instructions: [
      'Talk with the AI about the story you want to create',
      'Describe characters, settings, morals, or themes',
      'You can reference popular fairy tales or myths as inspiration',
      'The AI will ask questions to help craft the perfect story',
    ],
    tips: 'When you\'re happy with the story, click the big green "Review Story" button!',
  },
  {
    title: 'Step 2: Review Story Elements',
    description: 'Edit and refine your story components',
    icon: FiEdit3,
    color: 'green',
    instructions: [
      'The AI will extract key story elements: characters, setting, plot, and moral',
      'Review and edit each component to perfect your story',
      'You can go back to the Chat tab if you want to change the story significantly',
      'This is where you ensure everything is exactly how you want it',
    ],
    tips: 'When satisfied with the elements, proceed to Preview to see the final result!',
  },
  {
    title: 'Step 3: Preview Your Story',
    description: 'See how your story will look',
    icon: FiEye,
    color: 'purple',
    instructions: [
      'View your complete story as it will appear to readers',
      'Make sure everything looks perfect',
      'You can go back to edit if needed',
      'When ready, save as a draft or finalize your story!',
    ],
    tips: 'Use "Save Draft" to save your progress, or "Edit & Finalize" to complete the story!',
  },
];

export const OnboardingWizard: React.FC<OnboardingWizardProps> = ({
  isOpen,
  onClose,
  currentStep: pageStep,
  onStepComplete,
}) => {
  const [currentWizardStep, setCurrentWizardStep] = useState(0);
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  // Reset wizard step when opening
  useEffect(() => {
    if (isOpen) {
      setCurrentWizardStep(0);
    }
  }, [isOpen]);

  const currentStep = wizardSteps[currentWizardStep];
  const isLastStep = currentWizardStep === wizardSteps.length - 1;
  const isFirstStep = currentWizardStep === 0;

  const handleNext = () => {
    if (isLastStep) {
      if (onStepComplete) {
        onStepComplete(currentWizardStep);
      }
      onClose();
    } else {
      setCurrentWizardStep((prev) => prev + 1);
    }
  };

  const handlePrevious = () => {
    setCurrentWizardStep((prev) => Math.max(0, prev - 1));
  };

  const handleSkip = () => {
    onClose();
  };

  const StepIcon = currentStep.icon;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="2xl"
      isCentered
      closeOnOverlayClick={false}
    >
      <ModalOverlay bg="blackAlpha.700" backdropFilter="blur(10px)" />
      <ModalContent
        bg={bgColor}
        borderRadius="2xl"
        boxShadow="2xl"
        maxW="600px"
      >
        <ModalHeader borderBottomWidth={1} borderColor={borderColor} pb={4}>
          <HStack spacing={3}>
            <Flex
              w="50px"
              h="50px"
              borderRadius="xl"
              bg={`${currentStep.color}.100`}
              align="center"
              justify="center"
            >
              <Icon
                as={StepIcon}
                w={6}
                h={6}
                color={`${currentStep.color}.600`}
              />
            </Flex>
            <VStack align="start" spacing={0} flex={1}>
              <Text fontSize="xl" fontWeight="bold">
                {currentStep.title}
              </Text>
              <Text fontSize="sm" color="gray.600" fontWeight="normal">
                {currentStep.description}
              </Text>
            </VStack>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleSkip}
              leftIcon={<FiX />}
            >
              Skip
            </Button>
          </HStack>
        </ModalHeader>

        <ModalBody py={6}>
          <VStack spacing={4} align="stretch">
            {/* Progress indicator */}
            <HStack spacing={2}>
              {wizardSteps.map((_, index) => (
                <Box
                  key={index}
                  flex={1}
                  h="3px"
                  bg={
                    index <= currentWizardStep
                      ? `${currentStep.color}.500`
                      : 'gray.200'
                  }
                  borderRadius="full"
                  transition="all 0.3s"
                />
              ))}
            </HStack>

            {/* Step instructions */}
            <VStack spacing={3} align="stretch" py={4}>
              {currentStep.instructions.map((instruction, index) => (
                <HStack key={index} align="start" spacing={3}>
                  <Badge
                    colorScheme={currentStep.color}
                    borderRadius="full"
                    px={2}
                    fontSize="xs"
                  >
                    {index + 1}
                  </Badge>
                  <Text fontSize="md" flex={1}>
                    {instruction}
                  </Text>
                </HStack>
              ))}
            </VStack>

            {/* Tips section */}
            {currentStep.tips && (
              <Box
                bg={`${currentStep.color}.50`}
                borderLeftWidth={4}
                borderLeftColor={`${currentStep.color}.400`}
                p={4}
                borderRadius="md"
              >
                <HStack spacing={2}>
                  <Text fontSize="sm" fontWeight="bold" color={`${currentStep.color}.700`}>
                    💡 Tip:
                  </Text>
                  <Text fontSize="sm" color={`${currentStep.color}.700`}>
                    {currentStep.tips}
                  </Text>
                </HStack>
              </Box>
            )}
          </VStack>
        </ModalBody>

        <ModalFooter borderTopWidth={1} borderColor={borderColor} pt={4}>
          <HStack spacing={3} w="full" justify="space-between">
            <Button
              variant="ghost"
              onClick={handlePrevious}
              isDisabled={isFirstStep}
            >
              Previous
            </Button>
            <Text fontSize="sm" color="gray.500">
              {currentWizardStep + 1} of {wizardSteps.length}
            </Text>
            <Button
              colorScheme={isLastStep ? 'green' : currentStep.color}
              onClick={handleNext}
              rightIcon={isLastStep ? <FiCheck /> : <FiArrowRight />}
              size="lg"
              px={8}
            >
              {isLastStep ? "Let's Create!" : 'Next'}
            </Button>
          </HStack>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
};

export default OnboardingWizard;
