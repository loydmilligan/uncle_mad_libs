/**
 * MiniGameMatching Component
 * Matching game where user matches words to definitions
 */
import React, { useState, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Badge,
  useColorModeValue,
  useToast,
} from '@chakra-ui/react';
import { FiCheck, FiX } from 'react-icons/fi';

export interface MatchingPair {
  word: string;
  definition: string;
}

export interface MiniGameMatchingProps {
  /** Pairs to match */
  pairs: MatchingPair[];
  /** Callback when game is completed */
  onComplete?: (correct: number, total: number, timeSeconds: number) => void;
  /** Instructions text */
  instructions?: string;
}

interface MatchState {
  selectedWord: string | null;
  selectedDefinition: string | null;
  matched: Set<string>;
  incorrect: Set<string>;
}

/**
 * Word-definition matching mini-game
 */
export const MiniGameMatching: React.FC<MiniGameMatchingProps> = ({
  pairs,
  onComplete,
  instructions = 'Match each word with its correct definition',
}) => {
  const toast = useToast();
  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');

  const [matchState, setMatchState] = useState<MatchState>({
    selectedWord: null,
    selectedDefinition: null,
    matched: new Set(),
    incorrect: new Set(),
  });
  const [attempts, setAttempts] = useState(0);
  const [startTime] = useState(Date.now());
  const [shuffledWords] = useState(() =>
    [...pairs].map((p) => p.word).sort(() => Math.random() - 0.5)
  );
  const [shuffledDefinitions] = useState(() =>
    [...pairs].map((p) => p.definition).sort(() => Math.random() - 0.5)
  );

  // Check if game is complete
  useEffect(() => {
    if (matchState.matched.size === pairs.length && pairs.length > 0) {
      const timeSeconds = Math.floor((Date.now() - startTime) / 1000);
      const correct = matchState.matched.size;
      const total = pairs.length;

      toast({
        title: 'Game Complete!',
        description: `You matched all ${total} pairs correctly!`,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      if (onComplete) {
        onComplete(correct, total, timeSeconds);
      }
    }
  }, [matchState.matched, pairs.length, onComplete, startTime, toast]);

  /**
   * Handle word selection
   */
  const selectWord = (word: string) => {
    if (matchState.matched.has(word)) return;

    setMatchState((prev) => ({
      ...prev,
      selectedWord: prev.selectedWord === word ? null : word,
    }));
  };

  /**
   * Handle definition selection
   */
  const selectDefinition = (definition: string) => {
    if ([...matchState.matched].some((word) => {
      const pair = pairs.find((p) => p.word === word);
      return pair?.definition === definition;
    })) {
      return;
    }

    const newState = {
      ...matchState,
      selectedDefinition: matchState.selectedDefinition === definition ? null : definition,
    };

    // If both word and definition are selected, check match
    if (matchState.selectedWord && definition) {
      setAttempts((prev) => prev + 1);

      const pair = pairs.find((p) => p.word === matchState.selectedWord);
      const isMatch = pair?.definition === definition;

      if (isMatch) {
        // Correct match!
        const newMatched = new Set(matchState.matched);
        newMatched.add(matchState.selectedWord);

        setMatchState({
          selectedWord: null,
          selectedDefinition: null,
          matched: newMatched,
          incorrect: matchState.incorrect,
        });

        toast({
          title: 'Correct!',
          status: 'success',
          duration: 1000,
          isClosable: true,
        });
      } else {
        // Incorrect match
        const newIncorrect = new Set(matchState.incorrect);
        newIncorrect.add(matchState.selectedWord);
        newIncorrect.add(definition);

        setMatchState({
          selectedWord: null,
          selectedDefinition: null,
          matched: matchState.matched,
          incorrect: newIncorrect,
        });

        toast({
          title: 'Not quite!',
          description: 'Try again',
          status: 'error',
          duration: 1000,
          isClosable: true,
        });

        // Clear incorrect highlighting after a delay
        setTimeout(() => {
          setMatchState((prev) => ({
            ...prev,
            incorrect: new Set(),
          }));
        }, 1000);
      }
    } else {
      setMatchState(newState);
    }
  };

  /**
   * Get button color scheme for word
   */
  const getWordColorScheme = (word: string): string => {
    if (matchState.matched.has(word)) return 'green';
    if (matchState.incorrect.has(word)) return 'red';
    if (matchState.selectedWord === word) return 'blue';
    return 'gray';
  };

  /**
   * Get button color scheme for definition
   */
  const getDefinitionColorScheme = (definition: string): string => {
    const isMatched = [...matchState.matched].some((word) => {
      const pair = pairs.find((p) => p.word === word);
      return pair?.definition === definition;
    });

    if (isMatched) return 'green';
    if (matchState.incorrect.has(definition)) return 'red';
    if (matchState.selectedDefinition === definition) return 'blue';
    return 'gray';
  };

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
              Matching Game
            </Text>
            <Badge colorScheme="blue" fontSize="md" px={3} py={1}>
              {matchState.matched.size} / {pairs.length}
            </Badge>
          </HStack>
          <Text fontSize="sm" color="gray.600">
            {instructions}
          </Text>
        </VStack>

        {/* Game Area */}
        <HStack spacing={6} align="start">
          {/* Words Column */}
          <VStack spacing={3} flex={1}>
            <Text fontSize="sm" fontWeight="semibold" color="gray.600">
              WORDS
            </Text>
            {shuffledWords.map((word) => (
              <Button
                key={word}
                onClick={() => selectWord(word)}
                colorScheme={getWordColorScheme(word)}
                variant={matchState.selectedWord === word ? 'solid' : 'outline'}
                size="lg"
                w="full"
                isDisabled={matchState.matched.has(word)}
                leftIcon={
                  matchState.matched.has(word) ? (
                    <FiCheck />
                  ) : matchState.incorrect.has(word) ? (
                    <FiX />
                  ) : undefined
                }
              >
                {word}
              </Button>
            ))}
          </VStack>

          {/* Definitions Column */}
          <VStack spacing={3} flex={1}>
            <Text fontSize="sm" fontWeight="semibold" color="gray.600">
              DEFINITIONS
            </Text>
            {shuffledDefinitions.map((definition) => {
              const isMatched = [...matchState.matched].some((word) => {
                const pair = pairs.find((p) => p.word === word);
                return pair?.definition === definition;
              });

              return (
                <Button
                  key={definition}
                  onClick={() => selectDefinition(definition)}
                  colorScheme={getDefinitionColorScheme(definition)}
                  variant={matchState.selectedDefinition === definition ? 'solid' : 'outline'}
                  size="lg"
                  w="full"
                  isDisabled={isMatched}
                  leftIcon={
                    isMatched ? (
                      <FiCheck />
                    ) : matchState.incorrect.has(definition) ? (
                      <FiX />
                    ) : undefined
                  }
                  whiteSpace="normal"
                  height="auto"
                  py={3}
                  textAlign="left"
                >
                  {definition}
                </Button>
              );
            })}
          </VStack>
        </HStack>

        {/* Stats */}
        <HStack justify="space-between" pt={4} borderTop="1px solid" borderColor={borderColor}>
          <Text fontSize="sm" color="gray.600">
            Attempts: {attempts}
          </Text>
          <Text fontSize="sm" color="gray.600">
            Time: {Math.floor((Date.now() - startTime) / 1000)}s
          </Text>
        </HStack>
      </VStack>
    </Box>
  );
};

export default MiniGameMatching;
