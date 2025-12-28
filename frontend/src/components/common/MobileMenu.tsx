/**
 * Mobile Menu Component (T269)
 * iOS/Android-style bottom tab bar for mobile navigation
 */
import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  Box,
  HStack,
  VStack,
  Text,
  Icon,
  Circle,
  useBreakpointValue,
} from '@chakra-ui/react';
import {
  FiHome,
  FiPlus,
  FiFileText,
  FiUsers,
  FiBook,
  FiVideo,
  FiBookOpen,
  FiMessageCircle,
  FiUser,
} from 'react-icons/fi';
import { IconType } from 'react-icons';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';

interface TabItem {
  label: string;
  href: string;
  icon: IconType;
  badge?: number;
}

// Role-specific tabs
const UNCLE_MAT_TABS: TabItem[] = [
  { label: 'Home', href: '/uncle-mat/dashboard', icon: FiHome },
  { label: 'Create', href: '/uncle-mat/create-story', icon: FiPlus },
  { label: 'Drafts', href: '/uncle-mat/draft-stories', icon: FiFileText },
  { label: 'Groups', href: '/groups', icon: FiUsers },
  { label: 'Profile', href: '/profile', icon: FiUser },
];

const LIBBER_TABS: TabItem[] = [
  { label: 'Home', href: '/libber/dashboard', icon: FiHome },
  { label: 'Learn', href: '/libber/learning-session', icon: FiBook },
  { label: 'Videos', href: '/libber/my-videos', icon: FiVideo },
  { label: 'Books', href: '/libber/my-storybooks', icon: FiBookOpen },
  { label: 'Messages', href: '/libber/feedback', icon: FiMessageCircle },
];

interface MobileMenuProps {
  /** Optional: override default tabs */
  customTabs?: TabItem[];
}

/**
 * Individual Tab Button Component
 */
const TabButton: React.FC<{
  tab: TabItem;
  isActive: boolean;
  onClick: () => void;
}> = ({ tab, isActive, onClick }) => {
  return (
    <VStack
      as="button"
      spacing={1}
      align="center"
      justify="center"
      flex={1}
      h="100%"
      position="relative"
      color={isActive ? 'brand.500' : 'gray.500'}
      onClick={onClick}
      _active={{ transform: 'scale(0.95)' }}
      transition="all 0.15s"
      minW="60px"
      cursor="pointer"
      bg="transparent"
      border="none"
      outline="none"
      py={2}
    >
      {/* Active indicator at top */}
      {isActive && (
        <Box
          position="absolute"
          top="0"
          left="50%"
          transform="translateX(-50%)"
          w="32px"
          h="3px"
          bg="brand.500"
          borderRadius="full"
        />
      )}

      {/* Icon with optional badge */}
      <Box position="relative">
        <Icon
          as={tab.icon}
          boxSize={6}
          color={isActive ? 'brand.500' : 'gray.500'}
        />
        {tab.badge !== undefined && tab.badge > 0 && (
          <Circle
            size="18px"
            bg="red.500"
            color="white"
            fontSize="xs"
            fontWeight="bold"
            position="absolute"
            top="-6px"
            right="-8px"
          >
            {tab.badge > 9 ? '9+' : tab.badge}
          </Circle>
        )}
      </Box>

      {/* Label */}
      <Text
        fontSize="xs"
        fontWeight={isActive ? 'semibold' : 'normal'}
        color={isActive ? 'brand.500' : 'gray.500'}
        lineHeight="1"
      >
        {tab.label}
      </Text>
    </VStack>
  );
};

/**
 * Mobile Menu Component
 * Bottom tab bar navigation for mobile devices
 * Only visible on screens smaller than 'md' breakpoint (768px)
 */
export const MobileMenu: React.FC<MobileMenuProps> = ({ customTabs }) => {
  const { user, isAuthenticated } = useAuthStore();
  const { unreadCount } = useNotificationStore();
  const location = useLocation();
  const navigate = useNavigate();

  // Only show on mobile
  const isMobile = useBreakpointValue({ base: true, md: false });

  // Don't render on desktop or when not authenticated
  if (!isMobile || !isAuthenticated) {
    return null;
  }

  // Get role-specific tabs
  const baseTabs = customTabs || (
    user?.role === 'uncle_mat' ? UNCLE_MAT_TABS : LIBBER_TABS
  );

  // Add badges to specific tabs
  const tabs = baseTabs.map(tab => ({
    ...tab,
    badge: tab.href === '/libber/feedback' ? unreadCount : tab.badge,
  }));

  // Check if current path matches tab (includes child routes)
  const isActive = (href: string): boolean => {
    // Exact match for dashboard routes
    if (href.endsWith('/dashboard')) {
      return location.pathname === href;
    }
    // Prefix match for other routes
    return location.pathname.startsWith(href);
  };

  const handleTabClick = (href: string) => {
    navigate(href);
  };

  return (
    <>
      {/* Spacer to prevent content from being hidden behind menu */}
      <Box h="80px" />

      {/* Fixed bottom tab bar */}
      <Box
        position="fixed"
        bottom={0}
        left={0}
        right={0}
        bg="white"
        borderTop="1px"
        borderColor="gray.200"
        boxShadow="0 -2px 10px rgba(0,0,0,0.08)"
        zIndex={100}
        // Safe area for iOS notch/home indicator
        pb="env(safe-area-inset-bottom)"
      >
        <HStack
          justify="space-around"
          align="center"
          h="64px"
          px={1}
          maxW="container.sm"
          mx="auto"
        >
          {tabs.map((tab) => (
            <TabButton
              key={tab.href}
              tab={tab}
              isActive={isActive(tab.href)}
              onClick={() => handleTabClick(tab.href)}
            />
          ))}
        </HStack>
      </Box>
    </>
  );
};

export default MobileMenu;
