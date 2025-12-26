/**
 * Responsive Layout Components
 * Mobile/tablet-first layout system for Uncle Mad Libs
 */
import React from 'react';
import {
  Box,
  Container,
  Flex,
  HStack,
  VStack,
  IconButton,
  Drawer,
  DrawerBody,
  DrawerHeader,
  DrawerOverlay,
  DrawerContent,
  DrawerCloseButton,
  useDisclosure,
  Button,
  Text,
  Avatar,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
  MenuDivider,
} from '@chakra-ui/react';
import { HamburgerIcon } from '@chakra-ui/icons';

interface LayoutProps {
  children: React.ReactNode;
  showNavigation?: boolean;
}

interface NavigationItem {
  label: string;
  href: string;
  icon?: React.ReactNode;
}

interface AppLayoutProps extends LayoutProps {
  user?: {
    displayName: string;
    role: 'uncle_mat' | 'libber';
    avatarUrl?: string;
  };
  navigationItems?: NavigationItem[];
  onLogout?: () => void;
}

/**
 * Main application layout with responsive navigation
 */
export const AppLayout: React.FC<AppLayoutProps> = ({
  children,
  user,
  navigationItems = [],
  onLogout,
}) => {
  const { isOpen, onOpen, onClose } = useDisclosure();

  return (
    <Box minH="100vh" bg="gray.50">
      {/* Header */}
      <Box
        as="header"
        bg="white"
        borderBottom="1px"
        borderColor="gray.200"
        position="sticky"
        top={0}
        zIndex={10}
        boxShadow="sm"
      >
        <Container maxW="container.xl">
          <Flex h="64px" alignItems="center" justifyContent="space-between">
            {/* Logo */}
            <HStack spacing={3}>
              <IconButton
                display={{ base: 'flex', md: 'none' }}
                onClick={onOpen}
                icon={<HamburgerIcon />}
                variant="ghost"
                aria-label="Open menu"
                size="lg"
              />
              <Text fontSize="2xl" fontWeight="bold" color="brand.500" fontFamily="heading">
                Uncle Mad Libs
              </Text>
            </HStack>

            {/* Desktop Navigation */}
            <HStack spacing={4} display={{ base: 'none', md: 'flex' }}>
              {navigationItems.map((item) => (
                <Button
                  key={item.href}
                  as="a"
                  href={item.href}
                  variant="ghost"
                  leftIcon={item.icon as any}
                >
                  {item.label}
                </Button>
              ))}
            </HStack>

            {/* User Menu */}
            {user && (
              <Menu>
                <MenuButton
                  as={Button}
                  variant="ghost"
                  leftIcon={
                    <Avatar size="sm" name={user.displayName} src={user.avatarUrl} />
                  }
                >
                  <Text display={{ base: 'none', sm: 'block' }}>{user.displayName}</Text>
                </MenuButton>
                <MenuList>
                  <MenuItem>Profile</MenuItem>
                  <MenuItem>Settings</MenuItem>
                  <MenuDivider />
                  <MenuItem onClick={onLogout} color="red.500">
                    Logout
                  </MenuItem>
                </MenuList>
              </Menu>
            )}
          </Flex>
        </Container>
      </Box>

      {/* Mobile Navigation Drawer */}
      <Drawer isOpen={isOpen} placement="left" onClose={onClose}>
        <DrawerOverlay />
        <DrawerContent>
          <DrawerCloseButton size="lg" />
          <DrawerHeader borderBottomWidth="1px">
            <Text fontSize="xl" fontWeight="bold" color="brand.500" fontFamily="heading">
              Uncle Mad Libs
            </Text>
          </DrawerHeader>
          <DrawerBody>
            <VStack spacing={2} align="stretch" mt={4}>
              {navigationItems.map((item) => (
                <Button
                  key={item.href}
                  as="a"
                  href={item.href}
                  variant="ghost"
                  justifyContent="flex-start"
                  size="lg"
                  leftIcon={item.icon as any}
                  onClick={onClose}
                >
                  {item.label}
                </Button>
              ))}
            </VStack>
          </DrawerBody>
        </DrawerContent>
      </Drawer>

      {/* Main Content */}
      <Box as="main" py={6} px={{ base: 4, md: 6 }}>
        <Container maxW="container.xl">{children}</Container>
      </Box>
    </Box>
  );
};

/**
 * Simple centered layout for auth pages
 */
export const AuthLayout: React.FC<LayoutProps> = ({ children }) => {
  return (
    <Flex minH="100vh" align="center" justify="center" bg="gray.50" p={4}>
      <Box w="full" maxW="md">
        <VStack spacing={8} align="stretch">
          <Box textAlign="center">
            <Text fontSize="4xl" fontWeight="bold" color="brand.500" fontFamily="heading">
              Uncle Mad Libs
            </Text>
            <Text fontSize="lg" color="gray.600" mt={2}>
              Interactive Story Creation
            </Text>
          </Box>
          {children}
        </VStack>
      </Box>
    </Flex>
  );
};

/**
 * Card container for forms and content sections
 */
export const Card: React.FC<{
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
}> = ({ children, title, subtitle }) => {
  return (
    <Box bg="white" borderRadius="2xl" boxShadow="md" p={{ base: 6, md: 8 }}>
      {(title || subtitle) && (
        <Box mb={6}>
          {title && (
            <Text fontSize="2xl" fontWeight="bold" color="gray.800">
              {title}
            </Text>
          )}
          {subtitle && (
            <Text fontSize="md" color="gray.600" mt={1}>
              {subtitle}
            </Text>
          )}
        </Box>
      )}
      {children}
    </Box>
  );
};

/**
 * Responsive grid layout
 */
export const Grid: React.FC<{
  children: React.ReactNode;
  columns?: { base?: number; sm?: number; md?: number; lg?: number };
  spacing?: number | string;
}> = ({ children, columns = { base: 1, md: 2, lg: 3 }, spacing = 6 }) => {
  return (
    <Box
      display="grid"
      gridTemplateColumns={{
        base: `repeat(${columns.base || 1}, 1fr)`,
        sm: `repeat(${columns.sm || columns.base || 1}, 1fr)`,
        md: `repeat(${columns.md || 2}, 1fr)`,
        lg: `repeat(${columns.lg || 3}, 1fr)`,
      }}
      gap={spacing}
    >
      {children}
    </Box>
  );
};

/**
 * Page header component
 */
export const PageHeader: React.FC<{
  title: string;
  subtitle?: string;
  action?: React.ReactNode;
}> = ({ title, subtitle, action }) => {
  return (
    <Flex
      direction={{ base: 'column', sm: 'row' }}
      justify="space-between"
      align={{ base: 'flex-start', sm: 'center' }}
      mb={8}
      gap={4}
    >
      <Box>
        <Text fontSize="3xl" fontWeight="bold" color="gray.800" fontFamily="heading">
          {title}
        </Text>
        {subtitle && (
          <Text fontSize="lg" color="gray.600" mt={1}>
            {subtitle}
          </Text>
        )}
      </Box>
      {action && <Box>{action}</Box>}
    </Flex>
  );
};

export default AppLayout;
