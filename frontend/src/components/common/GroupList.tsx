/**
 * Group List Component
 * Displays a list of groups with member counts and actions
 */
import React from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Badge,
  Spinner,
  Center,
  Icon,
  Avatar,
  AvatarGroup,
  useToast,
} from '@chakra-ui/react';
import { FiUsers, FiPlus, FiArrowRight } from 'react-icons/fi';
import { Group } from '../../../../shared/types';

interface GroupListProps {
  /**
   * List of groups to display
   */
  groups: Group[];

  /**
   * Loading state
   */
  isLoading?: boolean;

  /**
   * Callback when a group is clicked
   */
  onGroupClick?: (group: Group) => void;

  /**
   * Callback when create group is clicked
   */
  onCreateGroup?: () => void;

  /**
   * Show create group button
   */
  showCreateButton?: boolean;

  /**
   * Empty state message
   */
  emptyMessage?: string;
}

/**
 * Group List Component
 */
export const GroupList: React.FC<GroupListProps> = ({
  groups,
  isLoading = false,
  onGroupClick,
  onCreateGroup,
  showCreateButton = true,
  emptyMessage = "You haven't joined any groups yet",
}) => {
  const toast = useToast();

  if (isLoading) {
    return (
      <Center py={12}>
        <Spinner size="lg" color="brand.500" thickness="4px" />
      </Center>
    );
  }

  if (groups.length === 0) {
    return (
      <Center py={12}>
        <VStack spacing={4}>
          <Icon as={FiUsers} boxSize={12} color="gray.400" />
          <Text fontSize="lg" color="gray.600">
            {emptyMessage}
          </Text>
          {showCreateButton && onCreateGroup && (
            <Button
              leftIcon={<FiPlus />}
              colorScheme="brand"
              onClick={onCreateGroup}
              size="lg"
            >
              Create Your First Group
            </Button>
          )}
        </VStack>
      </Center>
    );
  }

  return (
    <VStack spacing={4} align="stretch">
      {showCreateButton && onCreateGroup && (
        <Button
          leftIcon={<FiPlus />}
          colorScheme="brand"
          onClick={onCreateGroup}
          alignSelf="flex-start"
        >
          Create New Group
        </Button>
      )}

      <VStack spacing={3} align="stretch">
        {groups.map((group) => (
          <Box
            key={group.id}
            p={4}
            borderRadius="lg"
            borderWidth="1px"
            borderColor="gray.200"
            bg="white"
            _hover={{
              borderColor: 'brand.500',
              boxShadow: 'md',
              cursor: 'pointer',
              transform: 'translateY(-2px)',
            }}
            transition="all 0.2s"
            onClick={() => onGroupClick && onGroupClick(group)}
          >
            <HStack justify="space-between" align="flex-start">
              <VStack align="flex-start" spacing={2} flex={1}>
                <HStack spacing={3}>
                  <Icon as={FiUsers} boxSize={5} color="brand.500" />
                  <Text fontSize="lg" fontWeight="bold">
                    {group.name}
                  </Text>
                </HStack>

                {group.description && (
                  <Text fontSize="sm" color="gray.600" noOfLines={2}>
                    {group.description}
                  </Text>
                )}

                <HStack spacing={4}>
                  <HStack spacing={2}>
                    <Icon as={FiUsers} boxSize={4} color="gray.500" />
                    <Text fontSize="sm" color="gray.600">
                      {group.memberCount || 0} member{group.memberCount !== 1 ? 's' : ''}
                    </Text>
                  </HStack>

                  <Badge colorScheme="purple" fontSize="xs">
                    {new Date(group.createdAt).toLocaleDateString()}
                  </Badge>
                </HStack>
              </VStack>

              <Icon as={FiArrowRight} boxSize={5} color="gray.400" />
            </HStack>
          </Box>
        ))}
      </VStack>
    </VStack>
  );
};

export default GroupList;
