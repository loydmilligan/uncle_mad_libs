/**
 * MiniGameFillIn Component
 * Fill-in-the-blank game to practice word usage
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Input,
  Button,
  Badge,
  useColorModeValue,
  useToast,
  Icon,
} from '@chakra-ui/react';
import { FiCheck, FiX, FiChevronRight } from 'react-icons/fi';

export interface FillInQuestion {
  sentence: string; // Sentence with ___blank___ marker
  correctAnswer: string;
  hint?: string;
}

export interface MiniGameFillInProps {
  /** Questions to answer */
  questions: FillInQuestion[];
  /** Callback when game is completed */
  onComplete?: (correct: number, total: number, timeSeconds: number) => void;
  /** Instructions text */
  instructions?: string;
}

/**
 * Fill-in-the-blank mini-game
 */
export const MiniGameFillIn: React.FC<MiniGameFillInProps> = ({
  questions,
  onComplete,
  instructions = 'Fill in the blank with the correct word',
}) => {
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<string[]>(new Array(questions.length).fill(''));
  const [submitted, setSubmitted] = useState<boolean[]>(new Array(questions.length).fill(false));
  const [correct, setCorrect] = useState<boolean[]>(new Array(questions.length).fill(false));
  const [startTime] = useState(Date.now());

  const currentQuestion = questions[currentIndex];
  const isLastQuestion = currentIndex === questions.length - 1;
  const allAnswered = submitted.every((s) => s);

  /**
   * Check if answer is correct (case-insensitive)
   */
  const checkAnswer = (answer: string, correctAnswer: string): boolean => {
    return answer.trim().toLowerCase() === correctAnswer.trim().toLowerCase();
  };

  /**
   * Handle answer submission
   */
  const submitAnswer = () => {
    const answer = answers[currentIndex];

    if (!answer.trim()) {
      toast({
        title: 'Empty Answer',
        description: 'Please enter an answer',
        status: 'warning',
        duration: 2000,
        isClosable: true,
      });
      return;
    }

    const isCorrect = checkAnswer(answer, currentQuestion.correctAnswer);

    const newSubmitted = [...submitted];
    newSubmitted[currentIndex] = true;

    const newCorrect = [...correct];
    newCorrect[currentIndex] = isCorrect;

    setSubmitted(newSubmitted);
    setCorrect(newCorrect);

    toast({
      title: isCorrect ? 'Correct!' : 'Not quite',
      description: isCorrect
        ? 'Great job!'
        : `The correct answer is "${currentQuestion.correctAnswer}"`,
      status: isCorrect ? 'success' : 'error',
      duration: 3000,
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
      }, 1500);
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
   * Render sentence with blank
   */
  const renderSentence = () => {
    const parts = currentQuestion.sentence.split('___blank___');

    return (
      <Text fontSize="lg" lineHeight="tall">
        {parts[0]}
        <Input
          value={answers[currentIndex]}
          onChange={(e) => {
            const newAnswers = [...answers];
            newAnswers[currentIndex] = e.target.value;
            setAnswers(newAnswers);
          }}
          placeholder="your answer"
          size="md"
          width="200px"
          display="inline-flex"
          mx={2}
          isDisabled={submitted[currentIndex]}
          borderColor={
            submitted[currentIndex]
              ? correct[currentIndex]
                ? 'green.500'
                : 'red.500'
              : borderColor
          }
          bg={
            submitted[currentIndex]
              ? correct[currentIndex]
                ? 'green.50'
                : 'red.50'
              : 'white'
          }
        />
        {parts[1]}
      </Text>
    );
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
              Fill in the Blank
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
          bg={useColorModeValue('blue.50', 'blue.900')}
          borderRadius="md"
          minH="120px"
          display="flex"
          alignItems="center"
        >
          {renderSentence()}
        </Box>

        {/* Hint */}
        {currentQuestion.hint && !submitted[currentIndex] && (
          <Box
            p={3}
            bg="yellow.50"
            borderRadius="md"
            border="1px solid"
            borderColor="yellow.200"
          >
            <Text fontSize="sm" color="yellow.800">
              💡 <strong>Hint:</strong> {currentQuestion.hint}
            </Text>
          </Box>
        )}

        {/* Correct Answer (if submitted and wrong) */}
        {submitted[currentIndex] && !correct[currentIndex] && (
          <Box p={3} bg="red.50" borderRadius="md" border="1px solid" borderColor="red.200">
            <Text fontSize="sm" color="red.800">
              ✓ <strong>Correct Answer:</strong> {currentQuestion.correctAnswer}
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
            <Button onClick={submitAnswer} colorScheme="blue" flex={2} rightIcon={<FiCheck />}>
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
              {correctCount === questions.length ? 'Perfect!' : 'Complete'}
            </Badge>
          )}
        </HStack>
      </VStack>
    </Box>
  );
};

export default MiniGameFillIn;
