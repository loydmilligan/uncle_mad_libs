/**
 * Group Create Component
 * Modal form to create a new group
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
import { Group, GroupCreation } from '../../../../shared/types';

interface GroupCreateProps {
  /**
   * Is modal open
   */
  isOpen: boolean;

  /**
   * Callback to close modal
   */
  onClose: () => void;

  /**
   * Callback after successful group creation
   */
  onGroupCreated?: (group: Group) => void;
}

/**
 * Group Create Component
 */
export const GroupCreate: React.FC<GroupCreateProps> = ({
  isOpen,
  onClose,
  onGroupCreated,
}) => {
  const toast = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Form state
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!name.trim()) {
      toast({
        title: 'Error',
        description: 'Please enter a group name',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
      return;
    }

    try {
      setIsSubmitting(true);

      const groupData: GroupCreation = {
        name: name.trim(),
        description: description.trim() || undefined,
        settings: {
          isPrivate: false,
          requireApproval: false,
          notifyOnNewStory: true,
          notifyOnNewSubmission: true,
        },
      };

      const group = await groupService.createGroup(groupData);

      toast({
        title: 'Group Created',
        description: `Successfully created ${group.name}`,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

      // Reset form
      setName('');
      setDescription('');

      // Callback
      if (onGroupCreated) {
        onGroupCreated(group);
      }

      onClose();
    } catch (error: any) {
      toast({
        title: 'Failed to Create Group',
        description: error.message || 'An error occurred while creating the group',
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
        <ModalHeader>Create New Group</ModalHeader>
        <ModalCloseButton isDisabled={isSubmitting} />

        <form onSubmit={handleSubmit}>
          <ModalBody>
            <VStack spacing={4} align="stretch">
              <Text fontSize="sm" color="gray.600">
                Create a group to organize your Mad Libs stories and collaborate with
                Libbers and Uncle Mats.
              </Text>

              <FormControl isRequired>
                <FormLabel>Group Name</FormLabel>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter group name"
                  isDisabled={isSubmitting}
                  maxLength={100}
                />
                <Text fontSize="xs" color="gray.500" mt={1}>
                  Choose a descriptive name for your group
                </Text>
              </FormControl>

              <FormControl>
                <FormLabel>Description (Optional)</FormLabel>
                <Textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Describe the purpose of this group..."
                  rows={4}
                  isDisabled={isSubmitting}
                  maxLength={500}
                />
                <Text fontSize="xs" color="gray.500" mt={1}>
                  Help members understand what this group is about
                </Text>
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
                loadingText="Creating..."
              >
                Create Group
              </Button>
            </HStack>
          </ModalFooter>
        </form>
      </ModalContent>
    </Modal>
  );
};

export default GroupCreate;
