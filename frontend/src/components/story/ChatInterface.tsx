/**
 * Chat Interface Component
 * AI-powered chat interface for story creation with Claude
 */
import React, { useState, useRef, useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Input,
  Button,
  Text,
  Avatar,
  useColorModeValue,
  Spinner,
  IconButton,
  Tooltip,
} from '@chakra-ui/react';
import { FiSend, FiTrash2 } from 'react-icons/fi';
import { useSendChatMessage, useDeleteChatSession } from '../../services/chatService';
import { useStoryStore } from '../../store/storyStore';
import { ChatMessage } from '../../../../shared/types';

export interface ChatInterfaceProps {
  storyType?: string;
  groupId?: string;
  onStoryGenerated?: (storyText: string) => void;
  onReviewRequested?: () => void;
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({
  storyType = 'fairy_tale',
  groupId,
  onStoryGenerated,
  onReviewRequested,
}) => {
  const [inputMessage, setInputMessage] = useState('');
  const [showReviewButton, setShowReviewButton] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { chatMessages, isGenerating, chatSessionId } = useStoryStore();
  const sendMessage = useSendChatMessage();
  const deleteSession = useDeleteChatSession();

  const bgColor = useColorModeValue('white', 'gray.800');
  const userBgColor = useColorModeValue('brand.500', 'brand.600');
  const aiBgColor = useColorModeValue('gray.100', 'gray.700');

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  // Check if last AI message contains a complete story
  useEffect(() => {
    if (chatMessages.length === 0) {
      setShowReviewButton(false);
      return;
    }

    const lastMessage = chatMessages[chatMessages.length - 1];
    if (lastMessage?.role === 'assistant') {
      // Check if message contains story indicators
      const hasStoryStructure =
        lastMessage.content.includes('**Title:**') ||
        lastMessage.content.includes('**Characters:**') ||
        lastMessage.content.includes('**Setting:**') ||
        lastMessage.content.includes('**Moral:**') ||
        (lastMessage.content.length > 500 && lastMessage.content.includes('story'));

      setShowReviewButton(hasStoryStructure);
    }
  }, [chatMessages]);

  const handleReviewStory = async () => {
    if (isGenerating) return;

    try {
      // Send the "review" command
      await sendMessage.mutateAsync({
        message: 'review',
        sessionId: chatSessionId || undefined,
        storyType,
        groupId: groupId || undefined,
      });

      // Notify parent to switch to review tab
      if (onReviewRequested) {
        onReviewRequested();
      }
    } catch (error) {
      console.error('Failed to request review:', error);
    }
  };

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || isGenerating) return;


    const message = inputMessage.trim();
    setInputMessage('');

    try {
      await sendMessage.mutateAsync({
        message,
        sessionId: chatSessionId || undefined,
        storyType,
        groupId: groupId || undefined,
      });

      // Check if the AI response contains a complete story
      const lastMessage = chatMessages[chatMessages.length - 1];
      if (lastMessage?.role === 'assistant' && onStoryGenerated) {
        // Simple heuristic: if message is long enough, treat it as a story
        if (lastMessage.content.length > 200) {
          onStoryGenerated(lastMessage.content);
        }
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  const handleClearChat = async () => {
    if (!chatSessionId) return;

    try {
      await deleteSession.mutateAsync(chatSessionId);
    } catch (error) {
      console.error('Failed to clear chat:', error);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <VStack spacing={4} align="stretch" h="full">
      {/* Initial Instructions */}
      {chatMessages.length === 0 && (
        <Box p={6} bg={aiBgColor} borderRadius="lg">
          <Text fontSize="lg" fontWeight="semibold" mb={2}>
            Welcome to AI Story Creator!
          </Text>
          <Text color="gray.600">
            I'm here to help you create an amazing {storyType.replace('_', ' ')} for children.
            Tell me about the kind of story you'd like to create, and I'll help bring it to life!
          </Text>
          <Text color="gray.600" mt={2} fontSize="sm">
            You can tell me about:
          </Text>
          <VStack align="start" spacing={1} pl={4} mt={2}>
            <Text fontSize="sm">• Characters you want to include</Text>
            <Text fontSize="sm">• The setting or time period</Text>
            <Text fontSize="sm">• A moral or lesson to teach</Text>
            <Text fontSize="sm">• Any specific themes or topics</Text>
          </VStack>
        </Box>
      )}

      {/* Chat Messages */}
      <Box
        flex={1}
        overflowY="auto"
        p={4}
        bg={bgColor}
        borderRadius="lg"
        border="1px solid"
        borderColor="gray.200"
        maxH="500px"
      >
        <VStack spacing={4} align="stretch">
          {chatMessages.map((message, index) => (
            <MessageBubble
              key={index}
              message={message}
              userBgColor={userBgColor}
              aiBgColor={aiBgColor}
            />
          ))}

          {isGenerating && (
            <HStack spacing={3} align="start">
              <Avatar size="sm" name="AI Assistant" bg="brand.500" />
              <Box
                bg={aiBgColor}
                p={3}
                borderRadius="lg"
                maxW="80%"
              >
                <HStack spacing={2}>
                  <Spinner size="sm" />
                  <Text fontSize="sm" color="gray.600">
                    Crafting your story...
                  </Text>
                </HStack>
              </Box>
            </HStack>
          )}

          <div ref={messagesEndRef} />
        </VStack>
      </Box>

      {/* Big Green Review Button */}
      {showReviewButton && !isGenerating && (
        <Box
          w="full"
          bg="green.50"
          borderWidth={2}
          borderColor="green.400"
          borderRadius="xl"
          p={4}
          animation="pulse 2s ease-in-out infinite"
          sx={{
            '@keyframes pulse': {
              '0%, 100%': {
                boxShadow: '0 0 0 0 rgba(72, 187, 120, 0.4)',
              },
              '50%': {
                boxShadow: '0 0 0 15px rgba(72, 187, 120, 0)',
              },
            },
          }}
        >
          <VStack spacing={2}>
            <Text fontSize="sm" fontWeight="semibold" color="green.700">
              ✓ Story Created! Ready to review?
            </Text>
            <Button
              onClick={handleReviewStory}
              colorScheme="green"
              size="lg"
              w="full"
              fontSize="lg"
              fontWeight="bold"
              leftIcon={<FiSend />}
              _hover={{ transform: 'scale(1.02)' }}
              transition="all 0.2s"
            >
              Review Story →
            </Button>
            <Text fontSize="xs" color="green.600">
              Click to edit characters, setting, plot, and moral
            </Text>
          </VStack>
        </Box>
      )}

      {/* Input Area */}
      <HStack spacing={2}>
        <Input
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Type your message here..."
          disabled={isGenerating}
          size="lg"
          bg={bgColor}
        />
        <Button
          onClick={handleSendMessage}
          isLoading={isGenerating}
          isDisabled={!inputMessage.trim() || isGenerating}
          colorScheme="brand"
          size="lg"
          leftIcon={<FiSend />}
        >
          Send
        </Button>

        {chatSessionId && (
          <Tooltip label="Clear chat history">
            <IconButton
              aria-label="Clear chat"
              icon={<FiTrash2 />}
              onClick={handleClearChat}
              variant="ghost"
              colorScheme="red"
              size="lg"
            />
          </Tooltip>
        )}
      </HStack>
    </VStack>
  );
};

/**
 * Message Bubble Component
 */
interface MessageBubbleProps {
  message: ChatMessage;
  userBgColor: string;
  aiBgColor: string;
}

const MessageBubble: React.FC<MessageBubbleProps> = ({
  message,
  userBgColor,
  aiBgColor,
}) => {
  const isUser = message.role === 'user';

  return (
    <HStack
      spacing={3}
      align="start"
      justify={isUser ? 'flex-end' : 'flex-start'}
    >
      {!isUser && <Avatar size="sm" name="AI Assistant" bg="brand.500" />}

      <Box
        bg={isUser ? userBgColor : aiBgColor}
        color={isUser ? 'white' : 'inherit'}
        p={3}
        borderRadius="lg"
        maxW="80%"
      >
        <Text whiteSpace="pre-wrap">{message.content}</Text>
        {message.timestamp && (
          <Text
            fontSize="xs"
            color={isUser ? 'whiteAlpha.700' : 'gray.500'}
            mt={1}
          >
            {new Date(message.timestamp).toLocaleTimeString()}
          </Text>
        )}
      </Box>

      {isUser && <Avatar size="sm" name="You" bg="gray.500" />}
    </HStack>
  );
};

export default ChatInterface;
