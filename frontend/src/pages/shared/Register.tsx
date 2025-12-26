/**
 * Registration Page
 * New user registration page for Uncle Mad Libs
 */
import React, { useState } from 'react';
import { useNavigate, Link as RouterLink } from 'react-router-dom';
import {
  Box,
  Button,
  FormControl,
  FormLabel,
  Input,
  VStack,
  Text,
  Link,
  Alert,
  AlertIcon,
  AlertDescription,
  InputGroup,
  InputRightElement,
  IconButton,
  useToast,
  RadioGroup,
  Radio,
  HStack,
  FormHelperText,
} from '@chakra-ui/react';
import { ViewIcon, ViewOffIcon } from '@chakra-ui/icons';
import { AuthLayout, Card } from '../../components/common/Layout';
import { useRegister } from '../../services/authService';
import { UserRole } from '../../store/authStore';

export const Register: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const register = useRegister();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [role, setRole] = useState<UserRole>('libber');
  const [age, setAge] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};

    // Email validation
    if (!email.trim()) {
      newErrors.email = 'Email is required';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      newErrors.email = 'Please enter a valid email address';
    }

    // Password validation
    if (!password) {
      newErrors.password = 'Password is required';
    } else if (password.length < 8) {
      newErrors.password = 'Password must be at least 8 characters long';
    } else if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(password)) {
      newErrors.password = 'Password must contain uppercase, lowercase, and number';
    }

    // Confirm password validation
    if (!confirmPassword) {
      newErrors.confirmPassword = 'Please confirm your password';
    } else if (password !== confirmPassword) {
      newErrors.confirmPassword = 'Passwords do not match';
    }

    // Display name validation
    if (!displayName.trim()) {
      newErrors.displayName = 'Display name is required';
    } else if (displayName.trim().length < 2) {
      newErrors.displayName = 'Display name must be at least 2 characters';
    }

    // Age validation (required for Libbers)
    if (role === 'libber') {
      if (!age) {
        newErrors.age = 'Age is required for Libbers';
      } else {
        const ageNum = parseInt(age);
        if (isNaN(ageNum) || ageNum < 5 || ageNum > 100) {
          newErrors.age = 'Age must be between 5 and 100';
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      await register.mutateAsync({
        email,
        password,
        displayName: displayName.trim(),
        role,
        age: age ? parseInt(age) : undefined,
      });

      toast({
        title: 'Registration successful',
        description: 'Welcome to Uncle Mad Libs!',
        status: 'success',
        duration: 3000,
        isClosable: true,
      });

      // Redirect to home page
      navigate('/', { replace: true });
    } catch (error: any) {
      toast({
        title: 'Registration failed',
        description: error.message || 'An error occurred during registration',
        status: 'error',
        duration: 5000,
        isClosable: true,
      });
    }
  };

  return (
    <AuthLayout>
      <Card title="Create Account" subtitle="Join the storytelling adventure">
        <form onSubmit={handleSubmit}>
          <VStack spacing={6} align="stretch">
            {register.isError && (
              <Alert status="error" borderRadius="lg">
                <AlertIcon />
                <AlertDescription>
                  {(register.error as any)?.message || 'An error occurred during registration'}
                </AlertDescription>
              </Alert>
            )}

            <FormControl isInvalid={!!errors.email} isRequired>
              <FormLabel htmlFor="email" fontSize="lg" fontWeight="semibold">
                Email
              </FormLabel>
              <Input
                id="email"
                type="email"
                placeholder="your@email.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) {
                    setErrors({ ...errors, email: '' });
                  }
                }}
                size="lg"
                autoComplete="email"
                autoFocus
              />
              {errors.email && (
                <Text color="red.500" fontSize="sm" mt={1}>
                  {errors.email}
                </Text>
              )}
            </FormControl>

            <FormControl isInvalid={!!errors.displayName} isRequired>
              <FormLabel htmlFor="displayName" fontSize="lg" fontWeight="semibold">
                Display Name
              </FormLabel>
              <Input
                id="displayName"
                type="text"
                placeholder="What should we call you?"
                value={displayName}
                onChange={(e) => {
                  setDisplayName(e.target.value);
                  if (errors.displayName) {
                    setErrors({ ...errors, displayName: '' });
                  }
                }}
                size="lg"
                autoComplete="name"
              />
              {errors.displayName && (
                <Text color="red.500" fontSize="sm" mt={1}>
                  {errors.displayName}
                </Text>
              )}
            </FormControl>

            <FormControl isRequired>
              <FormLabel fontSize="lg" fontWeight="semibold">
                I am a...
              </FormLabel>
              <RadioGroup value={role} onChange={(value) => setRole(value as UserRole)}>
                <VStack align="start" spacing={3}>
                  <Radio value="uncle_mat" size="lg" colorScheme="brand">
                    <Box>
                      <Text fontWeight="semibold">Uncle Mat</Text>
                      <Text fontSize="sm" color="gray.600">
                        Create stories and mad libs for children
                      </Text>
                    </Box>
                  </Radio>
                  <Radio value="libber" size="lg" colorScheme="brand">
                    <Box>
                      <Text fontWeight="semibold">Libber</Text>
                      <Text fontSize="sm" color="gray.600">
                        Fill in blanks and enjoy stories (ages 5-10)
                      </Text>
                    </Box>
                  </Radio>
                </VStack>
              </RadioGroup>
            </FormControl>

            {role === 'libber' && (
              <FormControl isInvalid={!!errors.age} isRequired>
                <FormLabel htmlFor="age" fontSize="lg" fontWeight="semibold">
                  Age
                </FormLabel>
                <Input
                  id="age"
                  type="number"
                  placeholder="5-100"
                  value={age}
                  onChange={(e) => {
                    setAge(e.target.value);
                    if (errors.age) {
                      setErrors({ ...errors, age: '' });
                    }
                  }}
                  size="lg"
                  min={5}
                  max={100}
                />
                {errors.age && (
                  <Text color="red.500" fontSize="sm" mt={1}>
                    {errors.age}
                  </Text>
                )}
              </FormControl>
            )}

            <FormControl isInvalid={!!errors.password} isRequired>
              <FormLabel htmlFor="password" fontSize="lg" fontWeight="semibold">
                Password
              </FormLabel>
              <InputGroup size="lg">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="At least 8 characters"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors({ ...errors, password: '' });
                    }
                  }}
                  autoComplete="new-password"
                />
                <InputRightElement>
                  <IconButton
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    icon={showPassword ? <ViewOffIcon /> : <ViewIcon />}
                    onClick={() => setShowPassword(!showPassword)}
                    variant="ghost"
                    size="sm"
                  />
                </InputRightElement>
              </InputGroup>
              {errors.password ? (
                <Text color="red.500" fontSize="sm" mt={1}>
                  {errors.password}
                </Text>
              ) : (
                <FormHelperText fontSize="sm">
                  Must be at least 8 characters with uppercase, lowercase, and number
                </FormHelperText>
              )}
            </FormControl>

            <FormControl isInvalid={!!errors.confirmPassword} isRequired>
              <FormLabel htmlFor="confirmPassword" fontSize="lg" fontWeight="semibold">
                Confirm Password
              </FormLabel>
              <InputGroup size="lg">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  placeholder="Re-enter your password"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (errors.confirmPassword) {
                      setErrors({ ...errors, confirmPassword: '' });
                    }
                  }}
                  autoComplete="new-password"
                />
                <InputRightElement>
                  <IconButton
                    aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                    icon={showConfirmPassword ? <ViewOffIcon /> : <ViewIcon />}
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    variant="ghost"
                    size="sm"
                  />
                </InputRightElement>
              </InputGroup>
              {errors.confirmPassword && (
                <Text color="red.500" fontSize="sm" mt={1}>
                  {errors.confirmPassword}
                </Text>
              )}
            </FormControl>

            <Button
              type="submit"
              size="lg"
              width="full"
              isLoading={register.isPending}
              loadingText="Creating account..."
            >
              Create Account
            </Button>

            <Box textAlign="center">
              <Text fontSize="md" color="gray.600">
                Already have an account?{' '}
                <Link as={RouterLink} to="/login" color="brand.500" fontWeight="semibold">
                  Sign in
                </Link>
              </Text>
            </Box>
          </VStack>
        </form>
      </Card>
    </AuthLayout>
  );
};

export default Register;
