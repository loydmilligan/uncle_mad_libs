/**
 * Notifications Page
 * Full notifications page for viewing and managing all notifications
 */
import React from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Container,
  VStack,
  HStack,
  Button,
  Text,
  Box,
  Badge,
  useToast,
} from '@chakra-ui/react';
import { ArrowBackIcon } from '@chakra-ui/icons';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { NotificationList } from '../../components/common/NotificationList';
import { useNotificationStore } from '../../store/notificationStore';
import { useAuthStore } from '../../store/authStore';
import { NotificationResponse } from '../../../../shared/types';

/**
 * Notifications Page Component
 */
export const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();

  const { user } = useAuthStore();
  const { unreadCount } = useNotificationStore();

  /**
   * Handle notification click
   */
  const handleNotificationClick = (notification: NotificationResponse) => {
    // Navigate to the related route if available
    const route = getNotificationRoute(notification);
    if (route) {
      navigate(route);
    }
  };

  /**
   * Helper to get route from notification
   */
  const getNotificationRoute = (notification: NotificationResponse): string | null => {
    if (!notification.relatedEntityId) {
      return null;
    }

    // Use the appropriate route based on user role
    const rolePrefix = user?.role === 'libber' ? '/libber' : '/uncle-mat';

    switch (notification.notificationType) {
      case 'new_blanks':
        return `${rolePrefix}/sessions/${notification.relatedEntityId}`;
      case 'video_ready':
        return `${rolePrefix}/videos/${notification.relatedEntityId}`;
      case 'story_complete':
        return `${rolePrefix}/storybooks/${notification.relatedEntityId}`;
      case 'feedback_received':
        return `${rolePrefix}/feedback`;
      case 'session_reminder':
        return `${rolePrefix}/sessions/${notification.relatedEntityId}`;
      default:
        return null;
    }
  };

  /**
   * Handle back navigation
   */
  const handleBack = () => {
    navigate(-1);
  };

  return (
    <AppLayout
      user={
        user
          ? {
              displayName: user.displayName,
              role: user.role,
              avatarUrl: user.avatarUrl,
            }
          : undefined
      }
      onLogout={() => {
        // Logout handled by Layout component
        navigate('/login');
      }}
    >
      <Container maxW="container.lg" py={6}>
        <VStack spacing={6} align="stretch">
          {/* Page Header */}
          <PageHeader
            title="Notifications"
            subtitle={
              unreadCount > 0
                ? `You have ${unreadCount} unread notification${unreadCount === 1 ? '' : 's'}`
                : 'Stay updated with your activity'
            }
            action={
              <Button
                leftIcon={<ArrowBackIcon />}
                variant="ghost"
                onClick={handleBack}
                size="sm"
              >
                Back
              </Button>
            }
          />

          {/* Notification Stats */}
          {unreadCount > 0 && (
            <Box
              p={4}
              bg="blue.50"
              borderRadius="lg"
              borderWidth="1px"
              borderColor="blue.200"
            >
              <HStack spacing={3}>
                <Text fontSize="2xl">📬</Text>
                <VStack align="start" spacing={0}>
                  <HStack>
                    <Text fontSize="md" fontWeight="medium" color="blue.800">
                      You have new notifications!
                    </Text>
                    <Badge colorScheme="blue" fontSize="sm">
                      {unreadCount}
                    </Badge>
                  </HStack>
                  <Text fontSize="sm" color="blue.600">
                    Click on a notification to view its details
                  </Text>
                </VStack>
              </HStack>
            </Box>
          )}

          {/* Notification List */}
          <NotificationList
            onNotificationClick={handleNotificationClick}
            showFilters={true}
            showMarkAllAsRead={true}
            itemsPerPage={20}
          />
        </VStack>
      </Container>
    </AppLayout>
  );
};

export default Notifications;
