/**
 * Navigation Component (T268)
 * Desktop header navigation with role-aware menu items
 */
import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Box,
  Container,
  Flex,
  HStack,
  Button,
  Text,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
  Avatar,
  Icon,
} from '@chakra-ui/react';
import { ChevronDownIcon } from '@chakra-ui/icons';
import {
  FiHome,
  FiPlus,
  FiFileText,
  FiUsers,
  FiBook,
  FiVideo,
  FiBookOpen,
  FiUser,
  FiSettings,
  FiLogOut,
} from 'react-icons/fi';
import { IconType } from 'react-icons';
import { useAuthStore } from '../../store/authStore';
import { useLogout } from '../../services/authService';
import { NotificationBell } from './NotificationBell';

interface NavItem {
  label: string;
  href: string;
  icon: IconType;
  badge?: number;
}

// Role-specific navigation items
const UNCLE_MAT_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/uncle-mat/dashboard', icon: FiHome },
  { label: 'Create', href: '/uncle-mat/create-story', icon: FiPlus },
  { label: 'Drafts', href: '/uncle-mat/draft-stories', icon: FiFileText },
  { label: 'Groups', href: '/groups', icon: FiUsers },
];

const LIBBER_NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', href: '/libber/dashboard', icon: FiHome },
  { label: 'Learn', href: '/libber/learning-session', icon: FiBook },
  { label: 'Videos', href: '/libber/my-videos', icon: FiVideo },
  { label: 'Books', href: '/libber/my-storybooks', icon: FiBookOpen },
];

interface NavigationProps {
  /** Optional: override default navigation items */
  customItems?: NavItem[];
}

/**
 * Desktop Navigation Component
 * Displays logo, role-specific nav items, notifications, and user menu
 * Hidden on mobile (MobileMenu shows instead)
 */
export const Navigation: React.FC<NavigationProps> = ({ customItems }) => {
  const { user, isAuthenticated } = useAuthStore();
  const logoutMutation = useLogout();
  const location = useLocation();
  const navigate = useNavigate();

  // Get role-specific nav items
  const navItems = customItems || (
    user?.role === 'uncle_mat' ? UNCLE_MAT_NAV_ITEMS : LIBBER_NAV_ITEMS
  );

  // Determine dashboard route based on role
  const dashboardRoute = user?.role === 'uncle_mat'
    ? '/uncle-mat/dashboard'
    : '/libber/dashboard';

  // Check if current path matches nav item (includes child routes)
  const isActive = (href: string): boolean => {
    if (href === '/uncle-mat/dashboard' || href === '/libber/dashboard') {
      return location.pathname === href;
    }
    return location.pathname.startsWith(href);
  };

  const handleLogout = () => {
    logoutMutation.mutate();
  };

  return (
    <Box
      bg="white"
      borderBottom="1px"
      borderColor="gray.200"
      position="sticky"
      top={0}
      zIndex={20}
      boxShadow="sm"
    >
      <Container maxW="container.xl">
        <Flex h="64px" alignItems="center" justifyContent="space-between">
          {/* Logo - links to role-specific dashboard */}
          <HStack
            as={Link}
            to={isAuthenticated ? dashboardRoute : '/'}
            spacing={2}
            _hover={{ textDecoration: 'none', opacity: 0.9 }}
            transition="opacity 0.2s"
          >
            <Text
              fontSize="xl"
              fontWeight="bold"
              color="brand.500"
              fontFamily="heading"
            >
              Uncle Mad Libs
            </Text>
          </HStack>

          {/* Desktop Navigation Links */}
          <HStack spacing={1} display={{ base: 'none', md: 'flex' }}>
            {isAuthenticated && navItems.map((item) => (
              <Button
                key={item.href}
                as={Link}
                to={item.href}
                variant="ghost"
                size="sm"
                leftIcon={<Icon as={item.icon} />}
                color={isActive(item.href) ? 'brand.600' : 'gray.700'}
                bg={isActive(item.href) ? 'brand.50' : 'transparent'}
                fontWeight={isActive(item.href) ? 'semibold' : 'normal'}
                position="relative"
                _hover={{ bg: 'brand.50', color: 'brand.600' }}
                transition="all 0.2s"
              >
                {item.label}
                {/* Active indicator bar */}
                {isActive(item.href) && (
                  <Box
                    position="absolute"
                    bottom="0"
                    left="50%"
                    transform="translateX(-50%)"
                    w="60%"
                    h="3px"
                    bg="brand.500"
                    borderRadius="full"
                  />
                )}
              </Button>
            ))}
          </HStack>

          {/* Right side: Notifications + User Menu */}
          <HStack spacing={3}>
            {isAuthenticated && (
              <NotificationBell
                size="md"
                onViewAll={() => navigate('/notifications')}
              />
            )}

            {isAuthenticated && user ? (
              <Menu>
                <MenuButton
                  as={Button}
                  variant="ghost"
                  size="sm"
                  display={{ base: 'none', md: 'flex' }}
                  px={2}
                  _hover={{ bg: 'gray.100' }}
                >
                  <HStack spacing={2}>
                    <Avatar
                      size="sm"
                      name={user.displayName}
                      src={user.avatarUrl}
                      bg="brand.500"
                    />
                    <Text
                      display={{ base: 'none', lg: 'block' }}
                      fontWeight="medium"
                      maxW="120px"
                      isTruncated
                    >
                      {user.displayName}
                    </Text>
                    <ChevronDownIcon />
                  </HStack>
                </MenuButton>
                <MenuList shadow="lg" borderRadius="lg">
                  <MenuItem icon={<FiUser />}>Profile</MenuItem>
                  <MenuItem icon={<FiSettings />}>Settings</MenuItem>
                  <MenuDivider />
                  <MenuItem
                    icon={<FiLogOut />}
                    color="red.500"
                    onClick={handleLogout}
                  >
                    Logout
                  </MenuItem>
                </MenuList>
              </Menu>
            ) : (
              <HStack spacing={2} display={{ base: 'none', md: 'flex' }}>
                <Button
                  as={Link}
                  to="/login"
                  variant="ghost"
                  size="sm"
                >
                  Login
                </Button>
                <Button
                  as={Link}
                  to="/register"
                  colorScheme="brand"
                  size="sm"
                >
                  Sign Up
                </Button>
              </HStack>
            )}
          </HStack>
        </Flex>
      </Container>
    </Box>
  );
};

export default Navigation;
