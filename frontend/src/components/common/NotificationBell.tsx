/**
 * Notification Bell Component
 * Shows notification icon with badge and dropdown list
 */
import React, { useEffect } from 'react';
import {
  Box,
  IconButton,
  Popover,
  PopoverTrigger,
  PopoverContent,
  PopoverHeader,
  PopoverBody,
  PopoverFooter,
  Badge,
  VStack,
  HStack,
  Text,
  Button,
  Divider,
  Spinner,
  Center,
  useToast,
} from '@chakra-ui/react';
import { BellIcon } from '@chakra-ui/icons';
import { useNotificationStore } from '../../store/notificationStore';
import { notificationService } from '../../services/notificationService';
import {
  NotificationTypeIcons,
  NotificationTypeColors,
  formatNotificationTime,
  getNotificationRoute,
  NotificationResponse,
} from '../../../../shared/types';

interface NotificationBellProps {
  /**
   * Size of the bell icon button
   */
  size?: 'sm' | 'md' | 'lg';

  /**
   * Auto-refresh interval in milliseconds (default: 30000 = 30s)
   */
  refreshInterval?: number;

  /**
   * Maximum notifications to show in dropdown
   */
  maxPreviewCount?: number;

  /**
   * Callback when a notification is clicked
   */
  onNotificationClick?: (notification: NotificationResponse) => void;

  /**
   * Callback when "View All" is clicked
   */
  onViewAll?: () => void;
}

/**
 * Notification Bell Component
 * Displays notification icon with unread badge and dropdown preview
 */
export const NotificationBell: React.FC<NotificationBellProps> = ({
  size = 'md',
  refreshInterval = 30000,
  maxPreviewCount = 5,
  onNotificationClick,
  onViewAll,
}) => {
  const toast = useToast();

  const {
    notifications,
    unreadCount,
    isLoading,
    isDropdownOpen,
    setNotifications,
    setDropdownOpen,
    markNotificationAsRead,
    setLoading,
    setError,
  } = useNotificationStore();

  /**
   * Load notifications
   */
  const loadNotifications = async () => {
    try {
      setLoading(true);
      const response = await notificationService.listNotifications({
        page: 1,
        perPage: maxPreviewCount,
      });
      setNotifications(response);
    } catch (error: any) {
      console.error('Failed to load notifications:', error);
      setError(error.message || 'Failed to load notifications');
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

      // Close dropdown
      setDropdownOpen(false);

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
   * Handle "View All" click
   */
  const handleViewAll = () => {
    setDropdownOpen(false);
    if (onViewAll) {
      onViewAll();
    } else {
      window.location.href = '/notifications';
    }
  };

  /**
   * Load notifications on mount and set up refresh interval
   */
  useEffect(() => {
    loadNotifications();

    const interval = setInterval(loadNotifications, refreshInterval);

    return () => clearInterval(interval);
  }, [refreshInterval, maxPreviewCount]);

  /**
   * Render a single notification item
   */
  const renderNotification = (notification: NotificationResponse) => {
    const icon = NotificationTypeIcons[notification.notificationType];
    const colorScheme = NotificationTypeColors[notification.notificationType];
    const timeAgo = formatNotificationTime(notification.createdAt);

    return (
      <Box
        key={notification.id}
        p={3}
        borderRadius="md"
        bg={notification.readStatus ? 'white' : 'blue.50'}
        _hover={{ bg: notification.readStatus ? 'gray.50' : 'blue.100', cursor: 'pointer' }}
        onClick={() => handleNotificationClick(notification)}
        transition="background 0.2s"
      >
        <HStack spacing={3} align="flex-start">
          <Text fontSize="2xl">{icon}</Text>
          <VStack align="stretch" flex={1} spacing={1}>
            <HStack justify="space-between">
              <Text fontSize="sm" fontWeight={notification.readStatus ? 'normal' : 'bold'}>
                {notification.title}
              </Text>
              {!notification.readStatus && (
                <Badge colorScheme="blue" fontSize="xs">
                  New
                </Badge>
              )}
            </HStack>
            <Text fontSize="xs" color="gray.600" noOfLines={2}>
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
    <Popover
      isOpen={isDropdownOpen}
      onClose={() => setDropdownOpen(false)}
      placement="bottom-end"
      closeOnBlur={true}
    >
      <PopoverTrigger>
        <Box position="relative" display="inline-block">
          <IconButton
            icon={<BellIcon />}
            aria-label="Notifications"
            variant="ghost"
            size={size}
            onClick={() => setDropdownOpen(!isDropdownOpen)}
          />
          {unreadCount > 0 && (
            <Badge
              colorScheme="red"
              borderRadius="full"
              position="absolute"
              top="-2px"
              right="-2px"
              fontSize="xs"
              px={2}
              py={0.5}
            >
              {unreadCount > 99 ? '99+' : unreadCount}
            </Badge>
          )}
        </Box>
      </PopoverTrigger>

      <PopoverContent w={{ base: '90vw', sm: '400px' }} maxW="400px">
        <PopoverHeader fontWeight="bold" border="0" pb={2}>
          <HStack justify="space-between">
            <Text>Notifications</Text>
            {unreadCount > 0 && (
              <Badge colorScheme="blue" fontSize="xs">
                {unreadCount} unread
              </Badge>
            )}
          </HStack>
        </PopoverHeader>

        <Divider />

        <PopoverBody p={0}>
          {isLoading ? (
            <Center py={8}>
              <Spinner size="md" color="brand.500" />
            </Center>
          ) : notifications.length === 0 ? (
            <Center py={8}>
              <VStack spacing={2}>
                <Text fontSize="3xl">🔔</Text>
                <Text fontSize="sm" color="gray.500">
                  No notifications yet
                </Text>
              </VStack>
            </Center>
          ) : (
            <VStack
              spacing={0}
              align="stretch"
              maxH="400px"
              overflowY="auto"
              divider={<Divider />}
            >
              {notifications.slice(0, maxPreviewCount).map(renderNotification)}
            </VStack>
          )}
        </PopoverBody>

        {notifications.length > 0 && (
          <>
            <Divider />
            <PopoverFooter border="0" pt={2}>
              <Button
                variant="ghost"
                size="sm"
                width="100%"
                colorScheme="blue"
                onClick={handleViewAll}
              >
                View All Notifications
              </Button>
            </PopoverFooter>
          </>
        )}
      </PopoverContent>
    </Popover>
  );
};

export default NotificationBell;
