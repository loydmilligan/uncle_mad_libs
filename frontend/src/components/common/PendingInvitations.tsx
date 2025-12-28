/**
 * Pending Invitations Component
 * Displays pending group invitations for Libbers
 */
import React, { useEffect, useState } from 'react';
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
  useToast,
  Alert,
  AlertIcon,
  AlertDescription,
} from '@chakra-ui/react';
import { FiMail, FiCheck, FiX } from 'react-icons/fi';
import { groupService } from '../../services/groupService';
import { GroupInvitation } from '../../../../shared/types';

interface PendingInvitationsProps {
  /**
   * Callback after accepting an invitation
   */
  onInvitationAccepted?: (groupId: string) => void;

  /**
   * Callback after rejecting an invitation
   */
  onInvitationRejected?: () => void;

  /**
   * Auto-refresh interval in ms (0 to disable)
   */
  refreshInterval?: number;
}

/**
 * Pending Invitations Component
 */
export const PendingInvitations: React.FC<PendingInvitationsProps> = ({
  onInvitationAccepted,
  onInvitationRejected,
  refreshInterval = 30000, // 30 seconds
}) => {
  const toast = useToast();
  const [invitations, setInvitations] = useState<GroupInvitation[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadInvitations = async () => {
    try {
      setIsLoading(true);
      const response = await groupService.listInvitations();
      setInvitations(response.items);
    } catch (error: any) {
      console.error('Failed to load invitations:', error);
      toast({
        title: 'Error',
        description: 'Failed to load invitations',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadInvitations();

    if (refreshInterval > 0) {
      const interval = setInterval(loadInvitations, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [refreshInterval]);

  const handleAccept = async (invitation: GroupInvitation) => {
    try {
      setProcessingId(invitation.id);
      const response = await groupService.acceptInvitation(invitation.id);

      toast({
        title: 'Invitation Accepted',
        description: response.message,
        status: 'success',
        duration: 5000,
        isClosable: true,
      });

      // Remove from list
      setInvitations((prev) => prev.filter((inv) => inv.id !== invitation.id));

      // Callback
      if (onInvitationAccepted && response.groupId) {
        onInvitationAccepted(response.groupId);
      }
    } catch (error: any) {
      toast({
        title: 'Failed to Accept Invitation',
        description: error.message || 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setProcessingId(null);
    }
  };

  const handleReject = async (invitation: GroupInvitation) => {
    try {
      setProcessingId(invitation.id);
      const response = await groupService.rejectInvitation(invitation.id);

      toast({
        title: 'Invitation Rejected',
        description: response.message,
        status: 'info',
        duration: 3000,
        isClosable: true,
      });

      // Remove from list
      setInvitations((prev) => prev.filter((inv) => inv.id !== invitation.id));

      // Callback
      if (onInvitationRejected) {
        onInvitationRejected();
      }
    } catch (error: any) {
      toast({
        title: 'Failed to Reject Invitation',
        description: error.message || 'An error occurred',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    } finally {
      setProcessingId(null);
    }
  };

  const formatTimeAgo = (timestamp: string): string => {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return 'Today';
    } else if (diffDays === 1) {
      return 'Yesterday';
    } else if (diffDays < 7) {
      return `${diffDays} days ago`;
    } else {
      return date.toLocaleDateString();
    }
  };

  if (isLoading) {
    return (
      <Center py={8}>
        <Spinner size="md" color="brand.500" />
      </Center>
    );
  }

  if (invitations.length === 0) {
    return null; // Don't show anything if no invitations
  }

  return (
    <Box>
      <Alert status="info" borderRadius="lg" mb={4}>
        <AlertIcon />
        <AlertDescription>
          You have {invitations.length} pending group invitation
          {invitations.length !== 1 ? 's' : ''}
        </AlertDescription>
      </Alert>

      <VStack spacing={3} align="stretch">
        {invitations.map((invitation) => (
          <Box
            key={invitation.id}
            p={4}
            borderRadius="lg"
            borderWidth="1px"
            borderColor="blue.200"
            bg="blue.50"
          >
            <VStack align="stretch" spacing={3}>
              <HStack justify="space-between" align="flex-start">
                <HStack spacing={3}>
                  <Icon as={FiMail} boxSize={5} color="blue.500" />
                  <VStack align="flex-start" spacing={1}>
                    <Text fontSize="md" fontWeight="bold">
                      {invitation.groupName}
                    </Text>
                    <Text fontSize="sm" color="gray.600">
                      Invited by {invitation.invitedByName}
                    </Text>
                  </VStack>
                </HStack>

                <Badge colorScheme="blue" fontSize="xs">
                  {formatTimeAgo(invitation.createdAt)}
                </Badge>
              </HStack>

              {invitation.message && (
                <Text fontSize="sm" color="gray.700" fontStyle="italic">
                  "{invitation.message}"
                </Text>
              )}

              <HStack spacing={2}>
                <Badge colorScheme="purple" fontSize="xs">
                  Role: {invitation.roleInGroup === 'uncle_mat' ? 'Uncle Mat' : 'Libber'}
                </Badge>
                {invitation.expiresAt && (
                  <Badge colorScheme="orange" fontSize="xs">
                    Expires {formatTimeAgo(invitation.expiresAt)}
                  </Badge>
                )}
              </HStack>

              <HStack spacing={2}>
                <Button
                  size="sm"
                  colorScheme="green"
                  leftIcon={<FiCheck />}
                  onClick={() => handleAccept(invitation)}
                  isLoading={processingId === invitation.id}
                  loadingText="Accepting..."
                  flex={1}
                >
                  Accept
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  colorScheme="red"
                  leftIcon={<FiX />}
                  onClick={() => handleReject(invitation)}
                  isLoading={processingId === invitation.id}
                  loadingText="Rejecting..."
                  flex={1}
                >
                  Decline
                </Button>
              </HStack>
            </VStack>
          </Box>
        ))}
      </VStack>
    </Box>
  );
};

export default PendingInvitations;
