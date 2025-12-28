/**
 * Group Invite Component
 * Form to invite users to a group
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  FormControl,
  FormLabel,
  Input,
  Textarea,
  Select,
  useToast,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
} from '@chakra-ui/react';
import { groupService } from '../../services/groupService';
import { GroupInviteRequest } from '../../../../shared/types';

interface GroupInviteProps {
  /**
   * Group ID to invite to
   */
  groupId: string;

  /**
   * Group name for display
   */
  groupName: string;

  /**
   * Is modal open
   */
  isOpen: boolean;

  /**
   * Callback to close modal
   */
  onClose: () => void;

  /**
   * Callback after successful invitation
   */
  onInviteSent?: () => void;
}

/**
 * Group Invite Component
 */
export const GroupInvite: React.FC<GroupInviteProps> = ({
  groupId,
  groupName,
  isOpen,
  onClose,
  onInviteSent,
}) => {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [userId, setUserId] = useState('');
  const [roleInGroup, setRoleInGroup] = useState('libber');
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!userId.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a user ID',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      setIsSubmitting(true);

      const inviteData: GroupInviteRequest = {
        userId,
        roleInGroup,
        message: message.trim() || undefined,
      };

      const response = await groupService.inviteMember(groupId, inviteData);

      toast({
        title: 'Invitation Sent',
        description: response.message,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

      // Reset form
      setUserId('');
      setMessage('');
      setRoleInGroup('libber');

      // Callback
      if (onInviteSent) {
        onInviteSent();
      }

      onClose();
    } catch (error: any) {
      toast({
        title: 'Failed to Send Invitation',
        description: error.message || 'An error occurred while sending the invitation',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      onClose();
    }
  };

  return (
    <Modal isOpen={isOpen} onClose={handleClose} size="lg">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>Invite Member to {groupName}</ModalHeader>
        <ModalCloseButton isDisabled={isSubmitting} />

        <form onSubmit={handleSubmit}>
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <Text fontSize="sm" color="gray.600">
                Invite a user to join your group. They will receive a notification and can
                accept or decline the invitation.
              </Text>

              <FormControl isRequired>
                <FormLabel>User ID</FormLabel>
                <Input
                  value={userId}
                  onChange={(e) => setUserId(e.target.value)}
                  placeholder="Enter user ID"
                  isDisabled={isSubmitting}
                />
                <Text fontSize="xs" color="gray.500" mt={1}>
                  You can find a user's ID in their profile or from the user list
                </Text>
              </FormControl>

              <FormControl isRequired>
                <FormLabel>Role in Group</FormLabel>
                <Select
                  value={roleInGroup}
                  onChange={(e) => setRoleInGroup(e.target.value)}
                  isDisabled={isSubmitting}
                >
                  <option value="libber">Libber</option>
                  <option value="uncle_mat">Uncle Mat</option>
                </Select>
                <Text fontSize="xs" color="gray.500" mt={1}>
                  Libbers participate in stories. Uncle Mats can create stories and manage
                  the group.
                </Text>
              </FormControl>

              <FormControl>
                <FormLabel>Personal Message (Optional)</FormLabel>
                <Textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Add a personal message to your invitation..."
                  rows={3}
                  isDisabled={isSubmitting}
                />
              </FormControl>
            </VStack>
          </ModalBody>

          <ModalFooter>
            <HStack spacing={3}>
              <Button
                variant="ghost"
                onClick={handleClose}
                isDisabled={isSubmitting}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                colorScheme="brand"
                isLoading={isSubmitting}
                loadingText="Sending..."
              >
                Send Invitation
              </Button>
            </HStack>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
};

export default GroupInvite;
