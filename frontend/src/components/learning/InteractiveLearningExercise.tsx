/**
 * Interactive Learning Exercise Component
 *
 * Teaches word types (nouns, verbs, adjectives) through interactive
 * image-based exercises. Designed for children ages 5-10.
 */
import React, { useState, useCallback } from 'react';
import {
  Box,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Image,
  SimpleGrid,
  Card,
  CardBody,
  Icon,
  Circle,
  Progress,
  Badge,
  useColorModeValue,
  Fade,
  ScaleFade,
  Input,
  Wrap,
  WrapItem,
  Flex,
} from '@chakra-ui/react';
import {
  FiCheck,
  FiX,
  FiArrowRight,
  FiStar,
  FiHeart,
  FiZap,
  FiAward,
} from 'react-icons/fi';

// Exercise types
export type WordType = 'noun' | 'verb' | 'adjective' | 'rhyme' | 'synonym' | 'antonym';

export interface ExerciseStep {
  id: string;
  instruction: string;
  wordType: WordType;
  question: string;
  options: ExerciseOption[];
  correctAnswer: string;
  explanation: string;
}

export interface ExerciseOption {
  value: string;
  label: string;
}

export interface LearningExercise {
  id: string;
  title: string;
  imageUrl: string;
  imageDescription: string;
  steps: ExerciseStep[];
}

interface InteractiveLearningExerciseProps {
  exercise: LearningExercise;
  onComplete?: (results: ExerciseResult) => void;
  onSkip?: () => void;
}

interface ExerciseResult {
  exerciseId: string;
  correctAnswers: number;
  totalSteps: number;
  timeSpent: number;
}

// Word type colors and icons
const WORD_TYPE_CONFIG: Record<WordType, { color: string; icon: React.ElementType; label: string }> = {
  noun: { color: 'blue', icon: FiStar, label: 'Noun' },
  verb: { color: 'green', icon: FiZap, label: 'Verb' },
  adjective: { color: 'purple', icon: FiHeart, label: 'Adjective' },
  rhyme: { color: 'orange', icon: FiAward, label: 'Rhyme' },
  synonym: { color: 'teal', icon: FiStar, label: 'Synonym' },
  antonym: { color: 'red', icon: FiZap, label: 'Antonym' },
};

/**
 * Option button for multiple choice
 */
const OptionButton: React.FC<{
  option: ExerciseOption;
  isSelected: boolean;
  isCorrect: boolean | null;
  isDisabled: boolean;
  onClick: () => void;
}> = ({ option, isSelected, isCorrect, isDisabled, onClick }) => {
  const getBgColor = () => {
    if (isCorrect === null) {
      return isSelected ? 'brand.100' : 'white';
    }
    if (isCorrect) {
      return 'green.100';
    }
    return isSelected ? 'red.100' : 'white';
  };

  const getBorderColor = () => {
    if (isCorrect === null) {
      return isSelected ? 'brand.500' : 'gray.200';
    }
    if (isCorrect) {
      return 'green.500';
    }
    return isSelected ? 'red.500' : 'gray.200';
  };

  return (
    <Button
      h="60px"
      w="100%"
      bg={getBgColor()}
      borderWidth="2px"
      borderColor={getBorderColor()}
      borderRadius="xl"
      fontSize="lg"
      fontWeight="medium"
      onClick={onClick}
      isDisabled={isDisabled}
      _hover={{ transform: 'scale(1.02)' }}
      transition="all 0.2s"
      rightIcon={
        isCorrect !== null ? (
          isCorrect ? (
            <Icon as={FiCheck} color="green.500" boxSize={6} />
          ) : isSelected ? (
            <Icon as={FiX} color="red.500" boxSize={6} />
          ) : undefined
        ) : undefined
      }
    >
      {option.label}
    </Button>
  );
};

/**
 * Word type badge with explanation
 */
const WordTypeBadge: React.FC<{ wordType: WordType }> = ({ wordType }) => {
  const config = WORD_TYPE_CONFIG[wordType];

  return (
    <Badge
      colorScheme={config.color}
      fontSize="md"
      px={4}
      py={2}
      borderRadius="full"
      display="flex"
      alignItems="center"
      gap={2}
    >
      <Icon as={config.icon} />
      {config.label}
    </Badge>
  );
};

/**
 * Celebration animation component
 */
const CelebrationOverlay: React.FC<{ isVisible: boolean }> = ({ isVisible }) => {
  if (!isVisible) return null;

  return (
    <ScaleFade in={isVisible}>
      <Box
        position="absolute"
        top="50%"
        left="50%"
        transform="translate(-50%, -50%)"
        zIndex={10}
      >
        <VStack spacing={4}>
          <Circle size="100px" bg="green.100">
            <Icon as={FiCheck} boxSize={12} color="green.500" />
          </Circle>
          <Text fontSize="2xl" fontWeight="bold" color="green.600">
            Correct!
          </Text>
        </VStack>
      </Box>
    </ScaleFade>
  );
};

/**
 * Progress indicator
 */
const ExerciseProgress: React.FC<{
  currentStep: number;
  totalSteps: number;
  correctCount: number;
}> = ({ currentStep, totalSteps, correctCount }) => {
  const progressPercent = ((currentStep + 1) / totalSteps) * 100;

  return (
    <VStack spacing={2} w="100%">
      <Flex justify="space-between" w="100%">
        <Text fontSize="sm" color="gray.500">
          Question {currentStep + 1} of {totalSteps}
        </Text>
        <HStack spacing={1}>
          <Icon as={FiStar} color="yellow.500" />
          <Text fontSize="sm" fontWeight="bold" color="yellow.600">
            {correctCount} correct
          </Text>
        </HStack>
      </Flex>
      <Progress
        value={progressPercent}
        size="sm"
        colorScheme="brand"
        borderRadius="full"
        w="100%"
      />
    </VStack>
  );
};

/**
 * Main Interactive Learning Exercise component
 */
export const InteractiveLearningExercise: React.FC<InteractiveLearningExerciseProps> = ({
  exercise,
  onComplete,
  onSkip,
}) => {
  const [currentStepIndex, setCurrentStepIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<string | null>(null);
  const [isAnswerChecked, setIsAnswerChecked] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [showCelebration, setShowCelebration] = useState(false);
  const [startTime] = useState(Date.now());

  const bgColor = useColorModeValue('white', 'gray.800');
  const currentStep = exercise.steps[currentStepIndex];
  const isLastStep = currentStepIndex === exercise.steps.length - 1;
  const wordTypeConfig = WORD_TYPE_CONFIG[currentStep.wordType];

  const handleSelectAnswer = useCallback((answer: string) => {
    if (isAnswerChecked) return;
    setSelectedAnswer(answer);
  }, [isAnswerChecked]);

  const handleCheckAnswer = useCallback(() => {
    if (!selectedAnswer) return;

    setIsAnswerChecked(true);
    const isCorrect = selectedAnswer === currentStep.correctAnswer;

    if (isCorrect) {
      setCorrectCount((prev) => prev + 1);
      setShowCelebration(true);
      setTimeout(() => setShowCelebration(false), 1500);
    }
  }, [selectedAnswer, currentStep.correctAnswer]);

  const handleNextStep = useCallback(() => {
    if (isLastStep) {
      // Exercise complete
      const result: ExerciseResult = {
        exerciseId: exercise.id,
        correctAnswers: correctCount + (selectedAnswer === currentStep.correctAnswer ? 1 : 0),
        totalSteps: exercise.steps.length,
        timeSpent: Date.now() - startTime,
      };
      onComplete?.(result);
    } else {
      // Move to next step
      setCurrentStepIndex((prev) => prev + 1);
      setSelectedAnswer(null);
      setIsAnswerChecked(false);
    }
  }, [isLastStep, exercise, correctCount, selectedAnswer, currentStep.correctAnswer, startTime, onComplete]);

  return (
    <Card bg={bgColor} shadow="lg" borderRadius="2xl" overflow="hidden" position="relative">
      <CelebrationOverlay isVisible={showCelebration} />

      <CardBody p={6}>
        <VStack spacing={6} align="stretch">
          {/* Progress */}
          <ExerciseProgress
            currentStep={currentStepIndex}
            totalSteps={exercise.steps.length}
            correctCount={correctCount}
          />

          {/* Exercise Image */}
          <Box
            borderRadius="xl"
            overflow="hidden"
            bg="gray.100"
            position="relative"
          >
            <Image
              src={exercise.imageUrl}
              alt={exercise.imageDescription}
              w="100%"
              h="200px"
              objectFit="cover"
              fallback={
                <Box
                  h="200px"
                  display="flex"
                  alignItems="center"
                  justifyContent="center"
                  bg={`${wordTypeConfig.color}.100`}
                >
                  <Icon
                    as={wordTypeConfig.icon}
                    boxSize={16}
                    color={`${wordTypeConfig.color}.400`}
                  />
                </Box>
              }
            />
          </Box>

          {/* Word Type Badge */}
          <HStack justify="center">
            <WordTypeBadge wordType={currentStep.wordType} />
          </HStack>

          {/* Question */}
          <VStack spacing={2}>
            <Text fontSize="sm" color="gray.500" textAlign="center">
              {currentStep.instruction}
            </Text>
            <Heading size="md" textAlign="center">
              {currentStep.question}
            </Heading>
          </VStack>

          {/* Options */}
          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing={3}>
            {currentStep.options.map((option) => (
              <OptionButton
                key={option.value}
                option={option}
                isSelected={selectedAnswer === option.value}
                isCorrect={
                  isAnswerChecked
                    ? option.value === currentStep.correctAnswer
                      ? true
                      : selectedAnswer === option.value
                        ? false
                        : null
                    : null
                }
                isDisabled={isAnswerChecked}
                onClick={() => handleSelectAnswer(option.value)}
              />
            ))}
          </SimpleGrid>

          {/* Explanation (shown after answer) */}
          {isAnswerChecked && (
            <Fade in={isAnswerChecked}>
              <Box
                bg={selectedAnswer === currentStep.correctAnswer ? 'green.50' : 'orange.50'}
                p={4}
                borderRadius="xl"
                borderWidth="2px"
                borderColor={selectedAnswer === currentStep.correctAnswer ? 'green.200' : 'orange.200'}
              >
                <Text color="gray.700">{currentStep.explanation}</Text>
              </Box>
            </Fade>
          )}

          {/* Action Buttons */}
          <HStack justify="space-between">
            {onSkip && (
              <Button variant="ghost" onClick={onSkip}>
                Skip
              </Button>
            )}
            <Box flex={1} />
            {!isAnswerChecked ? (
              <Button
                colorScheme="brand"
                size="lg"
                onClick={handleCheckAnswer}
                isDisabled={!selectedAnswer}
                rightIcon={<Icon as={FiCheck} />}
              >
                Check Answer
              </Button>
            ) : (
              <Button
                colorScheme="brand"
                size="lg"
                onClick={handleNextStep}
                rightIcon={<Icon as={FiArrowRight} />}
              >
                {isLastStep ? 'Finish' : 'Next'}
              </Button>
            )}
          </HStack>
        </VStack>
      </CardBody>
    </Card>
  );
};

/**
 * Generate a sample exercise for demo/testing
 */
export function generateSampleExercise(): LearningExercise {
  return {
    id: 'demo-exercise-1',
    title: 'The Mighty Dinosaur',
    imageUrl: '/images/exercises/dinosaur.jpg',
    imageDescription: 'A colorful cartoon T-Rex with small arms and a big smile',
    steps: [
      {
        id: 'step-1',
        instruction: "Let's identify the subject!",
        wordType: 'noun',
        question: 'What do you see in this picture?',
        options: [
          { value: 'dinosaur', label: 'Dinosaur' },
          { value: 'tree', label: 'Tree' },
          { value: 'cloud', label: 'Cloud' },
          { value: 'house', label: 'House' },
        ],
        correctAnswer: 'dinosaur',
        explanation: 'A dinosaur is a NOUN! Nouns are words for people, places, animals, or things.',
      },
      {
        id: 'step-2',
        instruction: 'How would you describe it?',
        wordType: 'adjective',
        question: 'Which word describes this dinosaur?',
        options: [
          { value: 'big', label: 'Big' },
          { value: 'tiny', label: 'Tiny' },
          { value: 'fast', label: 'Fast' },
          { value: 'sleepy', label: 'Sleepy' },
        ],
        correctAnswer: 'big',
        explanation: "'Big' is an ADJECTIVE! Adjectives are describing words that tell us more about nouns.",
      },
      {
        id: 'step-3',
        instruction: "What's happening in the picture?",
        wordType: 'verb',
        question: 'What is the dinosaur doing?',
        options: [
          { value: 'roaring', label: 'Roaring' },
          { value: 'sleeping', label: 'Sleeping' },
          { value: 'swimming', label: 'Swimming' },
          { value: 'flying', label: 'Flying' },
        ],
        correctAnswer: 'roaring',
        explanation: "'Roaring' is a VERB! Verbs are action words that tell us what someone or something is doing.",
      },
      {
        id: 'step-4',
        instruction: 'Find the rhyme!',
        wordType: 'rhyme',
        question: 'Which word rhymes with "roar"?',
        options: [
          { value: 'door', label: 'Door' },
          { value: 'tree', label: 'Tree' },
          { value: 'run', label: 'Run' },
          { value: 'big', label: 'Big' },
        ],
        correctAnswer: 'door',
        explanation: "'Roar' and 'door' rhyme because they sound the same at the end! They both end in the 'or' sound.",
      },
    ],
  };
}

export default InteractiveLearningExercise;
