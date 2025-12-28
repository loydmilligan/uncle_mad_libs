/**
 * Groups Page
 * Main page for viewing and managing groups
 */
import React, { useEffect, useState } from 'react';
import {
  Box,
  Container,
  VStack,
  Heading,
  useDisclosure,
  useToast,
} from '@chakra-ui/react';
import { useNavigate } from 'react-router-dom';
import { GroupList } from '../../components/common/GroupList';
import { PendingInvitations } from '../../components/common/PendingInvitations';
import { GroupCreate } from '../../components/common/GroupCreate';
import { groupService } from '../../services/groupService';
import { Group } from '../../../../shared/types';
import { useAuthStore } from '../../store/authStore';

/**
 * Groups Page Component
 */
export const Groups: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { user } = useAuthStore();

  const [groups, setGroups] = useState<Group[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const { isOpen, onOpen, onClose } = useDisclosure();

  const loadGroups = async () => {
    try {
      setIsLoading(true);
      const response = await groupService.listGroups();
      setGroups(response.items);
    } catch (error: any) {
      console.error('Failed to load groups:', error);
      toast({
        title: 'Error',
        description: 'Failed to load groups',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadGroups();
  }, []);

  const handleGroupClick = (group: Group) => {
    navigate(`/groups/${group.id}`);
  };

  const handleCreateGroup = () => {
    onOpen();
  };

  const handleGroupCreated = (group: Group) => {
    // Add to list and navigate to the new group
    setGroups((prev) => [group, ...prev]);
    onClose();

    toast({
      title: 'Group Created',
      description: `Successfully created ${group.name}`,
      status: 'success',
      duration: 3000,
      isClosable: true,
    });

    // Navigate to the new group
    navigate(`/groups/${group.id}`);
  };

  const handleInvitationAccepted = (groupId: string) => {
    // Reload groups to include the newly joined group
    loadGroups();
  };

  const handleInvitationRejected = () => {
    // No action needed, invitation is removed from list
  };

  return (
    <Container maxW="container.lg" py={8}>
      <VStack spacing={8} align="stretch">
        <Heading size="lg">My Groups</Heading>

        {/* Show pending invitations for Libbers */}
        {user?.role === 'libber' && (
          <PendingInvitations
            onInvitationAccepted={handleInvitationAccepted}
            onInvitationRejected={handleInvitationRejected}
          />
        )}

        {/* Groups list */}
        <GroupList
          groups={groups}
          isLoading={isLoading}
          onGroupClick={handleGroupClick}
          onCreateGroup={handleCreateGroup}
          showCreateButton={true}
          emptyMessage="You haven't joined any groups yet"
        />

        {/* Create group modal */}
        <GroupCreate
          isOpen={isOpen}
          onClose={onClose}
          onGroupCreated={handleGroupCreated}
        />
      </VStack>
    </Container>
  );
};

export default Groups;
