/**
 * MiniGameMultipleChoice Component
 * Multiple choice quiz game
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Badge,
  Radio,
  RadioGroup,
  Stack,
  useColorModeValue,
  useToast,
  Icon,
} from '@chakra-ui/react';
import { FiCheck, FiX, FiChevronRight } from 'react-icons/fi';

export interface MultipleChoiceQuestion {
  question: string;
  options: string[];
  correctAnswer: string;
  explanation?: string;
}

export interface MiniGameMultipleChoiceProps {
  /** Questions to answer */
  questions: MultipleChoiceQuestion[];
  /** Callback when game is completed */
  onComplete?: (correct: number, total: number, timeSeconds: number) => void;
  /** Instructions text */
  instructions?: string;
}

/**
 * Multiple choice quiz mini-game
 */
export const MiniGameMultipleChoice: React.FC<MiniGameMultipleChoiceProps> = ({
  questions,
  onComplete,
  instructions = 'Choose the best answer for each question',
}) => {
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<string[]>(
    new Array(questions.length).fill('')
  );
  const [submitted, setSubmitted] = useState<boolean[]>(new Array(questions.length).fill(false));
  const [correct, setCorrect] = useState<boolean[]>(new Array(questions.length).fill(false));
  const [startTime] = useState(Date.now());

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const allAnswered = submitted.every((s) => s);
  const hasSelectedAnswer = selectedAnswers[currentIndex] !== '';

  /**
   * Handle answer submission
   */
  const submitAnswer = () => {
    const selectedAnswer = selectedAnswers[currentIndex];

    if (!selectedAnswer) {
      toast({
        title: 'No Answer Selected',
        description: 'Please select an answer',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      });
      return;
    }

    const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

    const newSubmitted = [...submitted];
    newSubmitted[currentIndex] = true;

    const newCorrect = [...correct];
    newCorrect[currentIndex] = isCorrect;

    setSubmitted(newSubmitted);
    setCorrect(newCorrect);

    toast({
      title: isCorrect ? 'Correct!' : 'Not quite',
      description: isCorrect
        ? currentQuestion.explanation || 'Great job!'
        : `The correct answer is "${currentQuestion.correctAnswer}"`,
      status: isCorrect ? 'success' : 'error',
      duration: 4000,
      isClosable: true,
    });

    // If last question and all answered, complete game
    if (isLastQuestion && newSubmitted.every((s) => s)) {
      const timeSeconds = Math.floor((Date.now() - startTime) / 1000);
      const correctCount = newCorrect.filter((c) => c).length;

      setTimeout(() => {
        if (onComplete) {
          onComplete(correctCount, questions.length, timeSeconds);
        }
      }, 2000);
    }
  };

  /**
   * Move to next question
   */
  const nextQuestion = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex(currentIndex + 1);
    }
  };

  /**
   * Move to previous question
   */
  const previousQuestion = () => {
    if (currentIndex > 0) {
      setCurrentIndex(currentIndex - 1);
    }
  };

  /**
   * Get option style based on state
   */
  const getOptionStyle = (option: string) => {
    if (!submitted[currentIndex]) {
      return {};
    }

    const isSelected = selectedAnswers[currentIndex] === option;
    const isCorrect = option === currentQuestion.correctAnswer;

    if (isCorrect) {
      return {
        bg: 'green.50',
        borderColor: 'green.500',
        borderWidth: '2px',
      };
    }

    if (isSelected && !isCorrect) {
      return {
        bg: 'red.50',
        borderColor: 'red.500',
        borderWidth: '2px',
      };
    }

    return {
      opacity: 0.5,
    };
  };

  const correctCount = correct.filter((c) => c).length;

  return (
    <Box
      p={6}
      bg={bgColor}
      borderRadius="lg"
      border="1px solid"
      borderColor={borderColor}
      boxShadow="md"
    >
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <VStack spacing={2} align="start">
          <HStack justify="space-between" w="full">
            <Text fontSize="xl" fontWeight="bold">
              Multiple Choice Quiz
            </Text>
            <Badge colorScheme="blue" fontSize="md" px={3} py={1}>
              Question {currentIndex + 1} / {questions.length}
            </Badge>
          </HStack>
          <Text fontSize="sm" color="gray.600">
            {instructions}
          </Text>
        </VStack>

        {/* Question */}
        <Box
          p={6}
          bg={useColorModeValue('purple.50', 'purple.900')}
          borderRadius="md"
          minH="100px"
          display="flex"
          alignItems="center"
        >
          <Text fontSize="lg" fontWeight="medium">
            {currentQuestion.question}
          </Text>
        </Box>

        {/* Options */}
        <RadioGroup
          value={selectedAnswers[currentIndex]}
          onChange={(value) => {
            if (!submitted[currentIndex]) {
              const newAnswers = [...selectedAnswers];
              newAnswers[currentIndex] = value;
              setSelectedAnswers(newAnswers);
            }
          }}
        >
          <Stack spacing={3}>
            {currentQuestion.options.map((option, index) => {
              const optionStyle = getOptionStyle(option);
              const isCorrectAnswer = option === currentQuestion.correctAnswer;
              const isSelectedWrong =
                submitted[currentIndex] &&
                selectedAnswers[currentIndex] === option &&
                !isCorrectAnswer;

              return (
                <Box
                  key={index}
                  p={4}
                  borderRadius="md"
                  border="1px solid"
                  borderColor={borderColor}
                  cursor={submitted[currentIndex] ? 'not-allowed' : 'pointer'}
                  transition="all 0.2s"
                  _hover={
                    !submitted[currentIndex]
                      ? {
                          bg: useColorModeValue('gray.50', 'gray.700'),
                          borderColor: 'blue.300',
                        }
                      : {}
                  }
                  {...optionStyle}
                >
                  <HStack spacing={3}>
                    <Radio value={option} isDisabled={submitted[currentIndex]}>
                      {option}
                    </Radio>
                    {submitted[currentIndex] && isCorrectAnswer && (
                      <Icon as={FiCheck} color="green.500" boxSize={5} />
                    )}
                    {isSelectedWrong && <Icon as={FiX} color="red.500" boxSize={5} />}
                  </HStack>
                </Box>
              );
            })}
          </Stack>
        </RadioGroup>

        {/* Explanation (if submitted) */}
        {submitted[currentIndex] && currentQuestion.explanation && (
          <Box
            p={4}
            bg={correct[currentIndex] ? 'green.50' : 'blue.50'}
            borderRadius="md"
            border="1px solid"
            borderColor={correct[currentIndex] ? 'green.200' : 'blue.200'}
          >
            <Text fontSize="sm" color={correct[currentIndex] ? 'green.800' : 'blue.800'}>
              💡 {currentQuestion.explanation}
            </Text>
          </Box>
        )}

        {/* Navigation */}
        <HStack spacing={3}>
          <Button
            onClick={previousQuestion}
            isDisabled={currentIndex === 0}
            variant="outline"
            flex={1}
          >
            Previous
          </Button>

          {!submitted[currentIndex] ? (
            <Button
              onClick={submitAnswer}
              colorScheme="blue"
              flex={2}
              rightIcon={<FiCheck />}
              isDisabled={!hasSelectedAnswer}
            >
              Submit Answer
            </Button>
          ) : (
            <Button
              onClick={nextQuestion}
              isDisabled={isLastQuestion}
              colorScheme="green"
              flex={2}
              rightIcon={<FiChevronRight />}
            >
              Next Question
            </Button>
          )}
        </HStack>

        {/* Progress */}
        <HStack justify="space-between" pt={4} borderTop="1px solid" borderColor={borderColor}>
          <HStack spacing={2}>
            <Icon as={FiCheck} color="green.500" />
            <Text fontSize="sm" color="gray.600">
              Correct: {correctCount} / {questions.length}
            </Text>
          </HStack>

          {allAnswered && (
            <Badge colorScheme={correctCount === questions.length ? 'green' : 'yellow'}>
              {correctCount === questions.length
                ? 'Perfect Score!'
                : `${Math.round((correctCount / questions.length) * 100)}%`}
            </Badge>
          )}
        </HStack>
      </VStack>
    </Box>
  );
};

export default MiniGameMultipleChoice;
