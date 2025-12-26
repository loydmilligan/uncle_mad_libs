/**
 * Protected Route Component
 * Handles authentication and authorization for routes
 */
import React, { useEffect } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Box, Spinner, Center, Text, VStack } from '@chakra-ui/react';
import { useAuthStore, UserRole } from '../../store/authStore';
import { useCurrentUser } from '../../services/authService';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
  requireAuth?: boolean;
}

/**
 * Protected route wrapper that handles authentication and role-based access
 */
export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  allowedRoles,
  requireAuth = true,
}) => {
  const location = useLocation();
  const { isAuthenticated, user } = useAuthStore();
  const { isLoading, error } = useCurrentUser();

  // If authentication is not required, render children directly
  if (!requireAuth) {
    return <>{children}</>;
  }

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Spinner size="xl" color="brand.500" thickness="4px" />
          <Text fontSize="lg" color="gray.600">
            Loading...
          </Text>
        </VStack>
      </Center>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check role-based access
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Text fontSize="2xl" fontWeight="bold" color="red.500">
            Access Denied
          </Text>
          <Text fontSize="lg" color="gray.600">
            You don't have permission to access this page.
          </Text>
          <Text fontSize="md" color="gray.500">
            Required role: {allowedRoles.join(' or ')}
          </Text>
        </VStack>
      </Center>
    );
  }

  // If there's an error fetching user data, show error state
  if (error) {
    return (
      <Center minH="100vh">
        <VStack spacing={4}>
          <Text fontSize="2xl" fontWeight="bold" color="red.500">
            Authentication Error
          </Text>
          <Text fontSize="lg" color="gray.600">
            There was a problem verifying your authentication.
          </Text>
          <Text fontSize="md" color="gray.500">
            Please try logging in again.
          </Text>
        </VStack>
      </Center>
    );
  }

  // Render protected content
  return <>{children}</>;
};

/**
 * Hook to check if user has specific role
 */
export const useHasRole = (role: UserRole): boolean => {
  const user = useAuthStore((state) => state.user);
  return user?.role === role;
};

/**
 * Hook to check if user has any of the specified roles
 */
export const useHasAnyRole = (roles: UserRole[]): boolean => {
  const user = useAuthStore((state) => state.user);
  return user ? roles.includes(user.role) : false;
};

/**
 * HOC for protecting components with role-based access
 */
export const withRoleProtection = <P extends object>(
  Component: React.ComponentType<P>,
  allowedRoles: UserRole[]
) => {
  return (props: P) => (
    <ProtectedRoute allowedRoles={allowedRoles}>
      <Component {...props} />
    </ProtectedRoute>
  );
};

export default ProtectedRoute;
