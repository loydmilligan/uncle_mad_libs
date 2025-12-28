/**
 * Group Details Page
 * Detailed view of a specific group with members and management options
 */
import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  VStack,
  HStack,
  Heading,
  Text,
  Button,
  Badge,
  Icon,
  Spinner,
  Center,
  useDisclosure,
  useToast,
  Divider,
  SimpleGrid,
  Avatar,
  IconButton,
} from '@chakra-ui/react';
import { useParams, useNavigate } from 'react-router-dom';
import { FiUsers, FiArrowLeft, FiUserPlus, FiSettings, FiBook } from 'react-icons/fi';
import { GroupInvite } from '../../components/common/GroupInvite';
import { StoryManager } from '../../components/story/StoryManager';
import { groupService } from '../../services/groupService';
import { GroupWithMembers, GroupMember } from '../../../../shared/types';
import { useAuthStore } from '../../store/authStore';

/**
 * Group Details Page Component
 */
export const GroupDetails: React.FC = () => {
  const { groupId } = useParams<{ groupId: string }>();
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuthStore();

  const [group, setGroup] = useState<GroupWithMembers | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const loadGroup = async () => {
    if (!groupId) return;

    try {
      setIsLoading(true);
      const groupData = await groupService.getGroup(groupId);
      setGroup(groupData);
    } catch (error: any) {
      console.error('Failed to load group:', error);
      toast({
        title: 'Error',
        description: 'Failed to load group details',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      // Navigate back if group not found
      navigate('/groups');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadGroup();
  }, [groupId]);

  const handleInviteSent = () => {
    // Reload group to update member list
    loadGroup();
  };

  const handleBack = () => {
    navigate('/groups');
  };

  // Check if current user is an Uncle Mat in this group
  const isUncleMat = group?.members.some(
    (member) => member.userId === user?.id && member.roleInGroup === 'uncle_mat'
  );

  if (isLoading) {
    return (
      <Center py={12}>
        <Spinner size="xl" color="brand.500" thickness="4px" />
      </Center>
    );
  }

  if (!group) {
    return (
      <Container maxW="container.lg" py={8}>
        <VStack spacing={4}>
          <Text fontSize="lg" color="gray.600">
            Group not found
          </Text>
          <Button leftIcon={<FiArrowLeft />} onClick={handleBack}>
            Back to Groups
          </Button>
        </VStack>
      </Container>
    );
  }

  // Separate members by role
  const uncleMats = group.members.filter((m) => m.roleInGroup === 'uncle_mat');
  const libbers = group.members.filter((m) => m.roleInGroup === 'libber');

  return (
    <Container maxW="container.lg" py={8}>
      <VStack spacing={6} align="stretch">
        {/* Header */}
        <HStack justify="space-between" align="flex-start">
          <VStack align="flex-start" spacing={2}>
            <Button
              leftIcon={<FiArrowLeft />}
              variant="ghost"
              size="sm"
              onClick={handleBack}
            >
              Back to Groups
            </Button>
            <HStack spacing={3}>
              <Icon as={FiUsers} boxSize={8} color="brand.500" />
              <Heading size="lg">{group.name}</Heading>
            </HStack>
            {group.description && (
              <Text fontSize="md" color="gray.600">
                {group.description}
              </Text>
            )}
          </VStack>

          {/* Actions - Only Uncle Mats can invite */}
          {isUncleMat && (
            <HStack spacing={2}>
              <Button
                leftIcon={<FiUserPlus />}
                colorScheme="brand"
                onClick={onOpen}
              >
                Invite Member
              </Button>
            </HStack>
          )}
        </HStack>

        <Divider />

        {/* Stats */}
        <SimpleGrid columns={{ base: 1, md: 3 }} spacing={4}>
          <Box p={4} borderRadius="lg" borderWidth="1px" bg="white">
            <VStack spacing={1}>
              <Text fontSize="2xl" fontWeight="bold" color="brand.500">
                {group.memberCount}
              </Text>
              <Text fontSize="sm" color="gray.600">
                Total Members
              </Text>
            </VStack>
          </Box>

          <Box p={4} borderRadius="lg" borderWidth="1px" bg="white">
            <VStack spacing={1}>
              <Text fontSize="2xl" fontWeight="bold" color="purple.500">
                {group.uncleMatsCount}
              </Text>
              <Text fontSize="sm" color="gray.600">
                Uncle Mats
              </Text>
            </VStack>
          </Box>

          <Box p={4} borderRadius="lg" borderWidth="1px" bg="white">
            <VStack spacing={1}>
              <Text fontSize="2xl" fontWeight="bold" color="blue.500">
                {group.libbersCount}
              </Text>
              <Text fontSize="sm" color="gray.600">
                Libbers
              </Text>
            </VStack>
          </Box>
        </SimpleGrid>

        {/* Story Manager Section (Uncle Mats only) */}
        {isUncleMat && (
          <Box p={6} borderRadius="lg" borderWidth="1px" bg="white">
            <StoryManager groupId={groupId!} isUncleMat={isUncleMat} />
          </Box>
        )}

        {/* Uncle Mats Section */}
        <Box>
          <Heading size="md" mb={4}>
            Uncle Mats ({uncleMats.length})
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
            {uncleMats.map((member) => (
              <Box
                key={member.id}
                p={4}
                borderRadius="lg"
                borderWidth="1px"
                bg="white"
              >
                <HStack spacing={3}>
                  <Avatar
                    size="md"
                    name={member.userDisplayName || 'Unknown'}
                    src={member.userAvatarUrl}
                  />
                  <VStack align="flex-start" spacing={1} flex={1}>
                    <Text fontWeight="bold">
                      {member.userDisplayName || 'Unknown User'}
                    </Text>
                    <HStack spacing={2}>
                      <Badge colorScheme="purple" fontSize="xs">
                        Uncle Mat
                      </Badge>
                      <Badge colorScheme="green" fontSize="xs">
                        {member.status}
                      </Badge>
                    </HStack>
                    <Text fontSize="xs" color="gray.500">
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </Text>
                  </VStack>
                </HStack>
              </Box>
            ))}
          </SimpleGrid>
        </Box>

        {/* Libbers Section */}
        <Box>
          <Heading size="md" mb={4}>
            Libbers ({libbers.length})
          </Heading>
          <SimpleGrid columns={{ base: 1, md: 2 }} spacing={3}>
            {libbers.map((member) => (
              <Box
                key={member.id}
                p={4}
                borderRadius="lg"
                borderWidth="1px"
                bg="white"
              >
                <HStack spacing={3}>
                  <Avatar
                    size="md"
                    name={member.userDisplayName || 'Unknown'}
                    src={member.userAvatarUrl}
                  />
                  <VStack align="flex-start" spacing={1} flex={1}>
                    <Text fontWeight="bold">
                      {member.userDisplayName || 'Unknown User'}
                    </Text>
                    <HStack spacing={2}>
                      <Badge colorScheme="blue" fontSize="xs">
                        Libber
                      </Badge>
                      <Badge colorScheme="green" fontSize="xs">
                        {member.status}
                      </Badge>
                    </HStack>
                    <Text fontSize="xs" color="gray.500">
                      Joined {new Date(member.joinedAt).toLocaleDateString()}
                    </Text>
                  </VStack>
                </HStack>
              </Box>
            ))}
          </SimpleGrid>

          {libbers.length === 0 && (
            <Center py={8}>
              <VStack spacing={2}>
                <Text fontSize="md" color="gray.600">
                  No Libbers yet
                </Text>
                {isUncleMat && (
                  <Text fontSize="sm" color="gray.500">
                    Invite Libbers to start creating Mad Libs stories together!
                  </Text>
                )}
              </VStack>
            </Center>
          )}
        </Box>

        {/* Group Info */}
        <Box p={4} borderRadius="lg" borderWidth="1px" bg="gray.50">
          <VStack align="flex-start" spacing={2}>
            <Text fontSize="sm" color="gray.600">
              Created {new Date(group.createdAt).toLocaleDateString()}
            </Text>
            {group.settings.isPrivate && (
              <Badge colorScheme="orange" fontSize="xs">
                Private Group
              </Badge>
            )}
          </VStack>
        </Box>

        {/* Invite modal */}
        <GroupInvite
          groupId={groupId!}
          groupName={group.name}
          isOpen={isOpen}
          onClose={onClose}
          onInviteSent={handleInviteSent}
        />
      </VStack>
    </Container>
  );
};

export default GroupDetails;
