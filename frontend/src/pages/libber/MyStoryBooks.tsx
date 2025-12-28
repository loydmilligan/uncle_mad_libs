/**
 * My Story Books Page (Libber)
 * Library page showing all published storybooks available to the Libber
 */
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  VStack,
  HStack,
  SimpleGrid,
  Box,
  Text,
  Button,
  Image,
  Badge,
  Input,
  InputGroup,
  InputLeftElement,
  Select,
  Alert,
  AlertIcon,
  AlertDescription,
  Spinner,
  useColorModeValue,
} from '@chakra-ui/react';
import { FiSearch, FiPlay, FiStar, FiClock } from 'react-icons/fi';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { useQuery } from '@tanstack/react-query';
import axios from 'axios';

interface StoryBookCard {
  id: string;
  title: string;
  description?: string;
  thumbnail_url?: string;
  total_duration?: number;
  view_count: number;
  published_at?: string;
  contribution_count?: number;
  selected_contribution_count?: number;
}

export const MyStoryBooks: React.FC = () => {
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'recent' | 'popular' | 'contributions'>('recent');

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');

  // Fetch available storybooks
  const {
    data: storybooks,
    isLoading,
    error,
  } = useQuery({
    queryKey: ['libber-storybooks'],
    queryFn: async () => {
      const response = await axios.get('/api/v1/storybooks/libbers/storybooks', {
        params: { published_only: true },
      });
      return response.data;
    },
  });

  // Filter and sort storybooks
  const filteredStorybooks = (storybooks || [])
    .filter((book: StoryBookCard) => {
      if (!searchQuery) return true;
      const query = searchQuery.toLowerCase();
      return (
        book.title.toLowerCase().includes(query) ||
        book.description?.toLowerCase().includes(query)
      );
    })
    .sort((a: StoryBookCard, b: StoryBookCard) => {
      switch (sortBy) {
        case 'popular':
          return b.view_count - a.view_count;
        case 'contributions':
          return (
            (b.contribution_count || 0) - (a.contribution_count || 0)
          );
        case 'recent':
        default:
          return (
            new Date(b.published_at || 0).getTime() -
            new Date(a.published_at || 0).getTime()
          );
      }
    });

  // Format duration
  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Format date
  const formatDate = (dateStr?: string): string => {
    if (!dateStr) return 'Recently';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  // Handle storybook click
  const handleStoryBookClick = (storybookId: string) => {
    navigate(`/libber/storybooks/${storybookId}`);
  };

  if (isLoading) {
    return (
      <AppLayout>
        <Container maxW="container.xl" py={8}>
          <VStack spacing={4}>
            <Spinner size="xl" color="blue.500" />
            <Text>Loading your storybooks...</Text>
          </VStack>
        </Container>
      </AppLayout>
    );
  }

  if (error) {
    return (
      <AppLayout>
        <Container maxW="container.xl" py={8}>
          <Alert status="error">
            <AlertIcon />
            <AlertDescription>Failed to load storybooks. Please try again later.</AlertDescription>
          </Alert>
        </Container>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Container maxW="container.xl" py={4}>
        <VStack spacing={6} align="stretch">
          {/* Page Header */}
          <PageHeader
            title="My Story Books"
            subtitle="Watch amazing stories created with your help!"
          />

          {/* Search and Filters */}
          <HStack spacing={4}>
            <InputGroup flex={1}>
              <InputLeftElement pointerEvents="none">
                <FiSearch color="gray" />
              </InputLeftElement>
              <Input
                placeholder="Search stories..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </InputGroup>

            <Select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'recent' | 'popular' | 'contributions')}
              maxW="200px"
            >
              <option value="recent">Most Recent</option>
              <option value="popular">Most Popular</option>
              <option value="contributions">My Contributions</option>
            </Select>
          </HStack>

          {/* Storybooks Grid */}
          {filteredStorybooks.length === 0 ? (
            <Box p={12} textAlign="center">
              {searchQuery ? (
                <VStack spacing={3}>
                  <Text fontSize="lg" color="gray.500">
                    No stories match "{searchQuery}"
                  </Text>
                  <Button onClick={() => setSearchQuery('')} variant="ghost">
                    Clear search
                  </Button>
                </VStack>
              ) : (
                <VStack spacing={3}>
                  <Text fontSize="lg" color="gray.500">
                    No storybooks available yet
                  </Text>
                  <Text color="gray.400">
                    Check back soon for new stories created by your Uncle Mats!
                  </Text>
                </VStack>
              )}
            </Box>
          ) : (
            <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={6}>
              {filteredStorybooks.map((book: StoryBookCard) => (
                <Box
                  key={book.id}
                  bg={bgColor}
                  border="2px"
                  borderColor={borderColor}
                  borderRadius="lg"
                  overflow="hidden"
                  cursor="pointer"
                  onClick={() => handleStoryBookClick(book.id)}
                  _hover={{
                    bg: hoverBg,
                    borderColor: 'blue.500',
                    transform: 'translateY(-4px)',
                    shadow: 'lg',
                  }}
                  transition="all 0.2s"
                >
                  {/* Thumbnail */}
                  {book.thumbnail_url ? (
                    <Image
                      src={book.thumbnail_url}
                      alt={book.title}
                      h="200px"
                      w="full"
                      objectFit="cover"
                    />
                  ) : (
                    <Box
                      h="200px"
                      bg="gradient-to-br from-blue.400 to-purple.500"
                      display="flex"
                      alignItems="center"
                      justifyContent="center"
                    >
                      <FiPlay size={64} color="white" opacity={0.5} />
                    </Box>
                  )}

                  {/* Content */}
                  <VStack p={4} spacing={3} align="stretch">
                    <VStack align="stretch" spacing={1}>
                      <Text fontWeight="bold" fontSize="lg" noOfLines={2}>
                        {book.title}
                      </Text>
                      {book.description && (
                        <Text fontSize="sm" color="gray.500" noOfLines={2}>
                          {book.description}
                        </Text>
                      )}
                    </VStack>

                    {/* Metadata */}
                    <HStack spacing={2} fontSize="xs" color="gray.500">
                      {book.total_duration && (
                        <HStack spacing={1}>
                          <FiClock />
                          <Text>{formatDuration(book.total_duration)}</Text>
                        </HStack>
                      )}
                      <Text>•</Text>
                      <Text>{formatDate(book.published_at)}</Text>
                    </HStack>

                    {/* Contribution Badge */}
                    {(book.contribution_count || 0) > 0 && (
                      <HStack spacing={2}>
                        <Badge colorScheme="yellow" fontSize="sm">
                          <HStack spacing={1}>
                            <FiStar />
                            <Text>
                              {book.selected_contribution_count || 0} of your words featured!
                            </Text>
                          </HStack>
                        </Badge>
                      </HStack>
                    )}

                    {/* Watch Button */}
                    <Button
                      leftIcon={<FiPlay />}
                      colorScheme="blue"
                      size="md"
                      w="full"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStoryBookClick(book.id);
                      }}
                    >
                      Watch Now
                    </Button>
                  </VStack>
                </Box>
              ))}
            </SimpleGrid>
          )}

          {/* Helpful Tip */}
          {filteredStorybooks.length > 0 && (
            <Alert status="info" variant="left-accent">
              <AlertIcon />
              <Text fontSize="sm">
                Stories with the ⭐ star badge contain words you submitted! Watch them to see your
                contributions highlighted.
              </Text>
            </Alert>
          )}
        </VStack>
      </Container>
    </AppLayout>
  );
};
