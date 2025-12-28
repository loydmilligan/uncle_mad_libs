/**
 * Notification List Component
 * Full list view of notifications with pagination and filtering
 */
import React, { useEffect } from 'react';
import {
  Box,
  VStack,
  HStack,
  Text,
  Button,
  Badge,
  Spinner,
  Center,
  Divider,
  useToast,
  Switch,
  FormControl,
  FormLabel,
  IconButton,
  Flex,
} from '@chakra-ui/react';
import { CheckIcon } from '@chakra-ui/icons';
import { useNotificationStore } from '../../store/notificationStore';
import { notificationService } from '../../services/notificationService';
import {
  NotificationTypeIcons,
  NotificationTypeColors,
  NotificationTypeLabels,
  formatNotificationTime,
  getNotificationRoute,
  NotificationResponse,
} from '../../../../shared/types';

interface NotificationListProps {
  /**
   * Callback when a notification is clicked
   */
  onNotificationClick?: (notification: NotificationResponse) => void;

  /**
   * Show filter controls
   */
  showFilters?: boolean;

  /**
   * Show mark all as read button
   */
  showMarkAllAsRead?: boolean;

  /**
   * Items per page
   */
  itemsPerPage?: number;
}

/**
 * Notification List Component
 * Full-featured notification list with filtering and pagination
 */
export const NotificationList: React.FC<NotificationListProps> = ({
  onNotificationClick,
  showFilters = true,
  showMarkAllAsRead = true,
  itemsPerPage = 20,
}) => {
  const toast = useToast();
  const [showUnreadOnly, setShowUnreadOnly] = React.useState(false);

  const {
    notifications,
    unreadCount,
    total,
    currentPage,
    isLoading,
    isMarkingAsRead,
    setNotifications,
    setLoading,
    setMarkingAsRead,
    setError,
    setPage,
    setPerPage,
    markNotificationAsRead,
    markAllAsRead: markAllAsReadStore,
  } = useNotificationStore();

  /**
   * Load notifications
   */
  const loadNotifications = async (page: number = currentPage) => {
    try {
      setLoading(true);
      const response = await notificationService.listNotifications({
        page,
        perPage: itemsPerPage,
        unreadOnly: showUnreadOnly,
      });
      setNotifications(response);
      setPage(page);
      setPerPage(itemsPerPage);
    } catch (error: any) {
      console.error('Failed to load notifications:', error);
      setError(error.message || 'Failed to load notifications');
      toast({
        title: 'Error',
        description: 'Failed to load notifications',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  /**
   * Mark notification as read and navigate
   */
  const handleNotificationClick = async (notification: NotificationResponse) => {
    try {
      // Mark as read if unread
      if (!notification.readStatus) {
        await notificationService.markAsRead(notification.id);
        markNotificationAsRead(notification.id);
      }

      // Call custom callback if provided
      if (onNotificationClick) {
        onNotificationClick(notification);
        return;
      }

      // Default: navigate to related route
      const route = getNotificationRoute(notification);
      if (route) {
        window.location.href = route;
      }
    } catch (error: any) {
      console.error('Failed to mark notification as read:', error);
      toast({
        title: 'Error',
        description: 'Failed to mark notification as read',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    }
  };

  /**
   * Mark all notifications as read
   */
  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAsRead(true);
      const response = await notificationService.markAllAsRead();
      markAllAsReadStore();
      toast({
        title: 'Success',
        description: response.message,
        status: 'success',
        duration: 3000,
        isClosable: true,
      });
    } catch (error: any) {
      console.error('Failed to mark all as read:', error);
      toast({
        title: 'Error',
        description: 'Failed to mark all notifications as read',
        status: 'error',
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setMarkingAsRead(false);
    }
  };

  /**
   * Handle page change
   */
  const handlePageChange = (newPage: number) => {
    loadNotifications(newPage);
  };

  /**
   * Load notifications on mount and when filters change
   */
  useEffect(() => {
    loadNotifications(1);
  }, [showUnreadOnly, itemsPerPage]);

  /**
   * Calculate pagination info
   */
  const totalPages = Math.ceil(total / itemsPerPage);
  const hasNextPage = currentPage < totalPages;
  const hasPrevPage = currentPage > 1;

  /**
   * Render a single notification item
   */
  const renderNotification = (notification: NotificationResponse) => {
    const icon = NotificationTypeIcons[notification.notificationType];
    const colorScheme = NotificationTypeColors[notification.notificationType];
    const typeLabel = NotificationTypeLabels[notification.notificationType];
    const timeAgo = formatNotificationTime(notification.createdAt);

    return (
      <Box
        key={notification.id}
        p={4}
        borderRadius="lg"
        bg={notification.readStatus ? 'white' : 'blue.50'}
        borderWidth="1px"
        borderColor={notification.readStatus ? 'gray.200' : 'blue.200'}
        _hover={{
          bg: notification.readStatus ? 'gray.50' : 'blue.100',
          cursor: 'pointer',
          transform: 'translateY(-2px)',
          boxShadow: 'md',
        }}
        onClick={() => handleNotificationClick(notification)}
        transition="all 0.2s"
      >
        <HStack spacing={4} align="flex-start">
          <Text fontSize="3xl">{icon}</Text>
          <VStack align="stretch" flex={1} spacing={2}>
            <HStack justify="space-between" flexWrap="wrap">
              <Text fontSize="md" fontWeight={notification.readStatus ? 'normal' : 'bold'}>
                {notification.title}
              </Text>
              <HStack spacing={2}>
                {!notification.readStatus && (
                  <Badge colorScheme="blue" fontSize="xs">
                    New
                  </Badge>
                )}
                <Badge colorScheme={colorScheme} fontSize="xs">
                  {typeLabel}
                </Badge>
              </HStack>
            </HStack>
            <Text fontSize="sm" color="gray.600">
              {notification.body}
            </Text>
            <Text fontSize="xs" color="gray.500">
              {timeAgo}
            </Text>
          </VStack>
        </HStack>
      </Box>
    );
  };

  return (
    <VStack spacing={4} align="stretch">
      {/* Header with filters and actions */}
      {(showFilters || showMarkAllAsRead) && (
        <Flex
          direction={{ base: 'column', sm: 'row' }}
          justify="space-between"
          align={{ base: 'stretch', sm: 'center' }}
          gap={4}
          p={4}
          bg="white"
          borderRadius="lg"
          borderWidth="1px"
          borderColor="gray.200"
        >
          {showFilters && (
            <FormControl display="flex" alignItems="center" w="auto">
              <FormLabel htmlFor="unread-filter" mb="0" fontSize="sm">
                Show unread only
              </FormLabel>
              <Switch
                id="unread-filter"
                isChecked={showUnreadOnly}
                onChange={(e) => setShowUnreadOnly(e.target.checked)}
                colorScheme="blue"
              />
            </FormControl>
          )}

          {showMarkAllAsRead && unreadCount > 0 && (
            <Button
              size="sm"
              colorScheme="blue"
              leftIcon={<CheckIcon />}
              onClick={handleMarkAllAsRead}
              isLoading={isMarkingAsRead}
              loadingText="Marking..."
            >
              Mark All as Read ({unreadCount})
            </Button>
          )}
        </Flex>
      )}

      {/* Notification list */}
      {isLoading ? (
        <Center py={12}>
          <Spinner size="lg" color="brand.500" thickness="4px" />
        </Center>
      ) : notifications.length === 0 ? (
        <Center py={12}>
          <VStack spacing={4}>
            <Text fontSize="5xl">🔔</Text>
            <Text fontSize="lg" fontWeight="medium" color="gray.600">
              {showUnreadOnly ? 'No unread notifications' : 'No notifications yet'}
            </Text>
            <Text fontSize="sm" color="gray.500">
              {showUnreadOnly
                ? 'Check back later for new updates'
                : "You'll see notifications here when you receive them"}
            </Text>
          </VStack>
        </Center>
      ) : (
        <>
          <VStack spacing={3} align="stretch">
            {notifications.map(renderNotification)}
          </VStack>

          {/* Pagination */}
          {totalPages > 1 && (
            <Flex
              justify="space-between"
              align="center"
              p={4}
              bg="white"
              borderRadius="lg"
              borderWidth="1px"
              borderColor="gray.200"
            >
              <Text fontSize="sm" color="gray.600">
                Page {currentPage} of {totalPages} ({total} total)
              </Text>
              <HStack spacing={2}>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePageChange(currentPage - 1)}
                  isDisabled={!hasPrevPage || isLoading}
                >
                  Previous
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => handlePageChange(currentPage + 1)}
                  isDisabled={!hasNextPage || isLoading}
                >
                  Next
                </Button>
              </HStack>
            </Flex>
          )}
        </>
      )}
    </VStack>
  );
};

export default NotificationList;
