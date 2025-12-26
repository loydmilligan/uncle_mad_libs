/**
 * Chakra UI Theme Configuration
 * Mobile/tablet-first design system for Uncle Mad Libs
 */
import { extendTheme, type ThemeConfig } from '@chakra-ui/react';

// Theme configuration
const config: ThemeConfig = {
  initialColorMode: 'light',
  useSystemColorMode: false,
};

// Color palette optimized for children and readability
const colors = {
  brand: {
    50: '#e3f2fd',
    100: '#bbdefb',
    200: '#90caf9',
    300: '#64b5f6',
    400: '#42a5f5',
    500: '#2196f3', // Primary brand color
    600: '#1e88e5',
    700: '#1976d2',
    800: '#1565c0',
    900: '#0d47a1',
  },
  accent: {
    50: '#fff3e0',
    100: '#ffe0b2',
    200: '#ffcc80',
    300: '#ffb74d',
    400: '#ffa726',
    500: '#ff9800', // Accent color for CTAs
    600: '#fb8c00',
    700: '#f57c00',
    800: '#ef6c00',
    900: '#e65100',
  },
  success: {
    500: '#4caf50',
  },
  warning: {
    500: '#ff9800',
  },
  error: {
    500: '#f44336',
  },
};

// Typography - larger sizes for children's readability
const fonts = {
  heading: `'Comic Neue', 'Comic Sans MS', cursive`,
  body: `'Open Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif`,
};

const fontSizes = {
  xs: '0.875rem',
  sm: '1rem',
  md: '1.125rem',
  lg: '1.25rem',
  xl: '1.5rem',
  '2xl': '1.875rem',
  '3xl': '2.25rem',
  '4xl': '3rem',
  '5xl': '3.75rem',
  '6xl': '4.5rem',
};

// Spacing - touch-friendly sizes for mobile/tablet
const space = {
  xs: '0.25rem',
  sm: '0.5rem',
  md: '1rem',
  lg: '1.5rem',
  xl: '2rem',
  '2xl': '3rem',
  '3xl': '4rem',
};

// Component styles
const components = {
  Button: {
    baseStyle: {
      fontWeight: 'bold',
      borderRadius: 'xl',
      _focus: {
        boxShadow: 'outline',
      },
    },
    sizes: {
      sm: {
        fontSize: 'md',
        px: 4,
        py: 3,
        minH: '44px', // Touch-friendly minimum
      },
      md: {
        fontSize: 'lg',
        px: 6,
        py: 4,
        minH: '48px',
      },
      lg: {
        fontSize: 'xl',
        px: 8,
        py: 5,
        minH: '56px',
      },
    },
    variants: {
      solid: {
        bg: 'brand.500',
        color: 'white',
        _hover: {
          bg: 'brand.600',
          _disabled: {
            bg: 'brand.500',
          },
        },
        _active: {
          bg: 'brand.700',
        },
      },
      accent: {
        bg: 'accent.500',
        color: 'white',
        _hover: {
          bg: 'accent.600',
          _disabled: {
            bg: 'accent.500',
          },
        },
        _active: {
          bg: 'accent.700',
        },
      },
    },
    defaultProps: {
      size: 'md',
      variant: 'solid',
    },
  },
  Input: {
    sizes: {
      md: {
        field: {
          fontSize: 'lg',
          px: 4,
          py: 3,
          minH: '48px',
        },
      },
      lg: {
        field: {
          fontSize: 'xl',
          px: 5,
          py: 4,
          minH: '56px',
        },
      },
    },
    variants: {
      outline: {
        field: {
          borderColor: 'gray.300',
          _hover: {
            borderColor: 'brand.400',
          },
          _focus: {
            borderColor: 'brand.500',
            boxShadow: '0 0 0 1px var(--chakra-colors-brand-500)',
          },
        },
      },
    },
    defaultProps: {
      size: 'md',
    },
  },
  Card: {
    baseStyle: {
      container: {
        borderRadius: '2xl',
        boxShadow: 'md',
        overflow: 'hidden',
      },
    },
  },
  Heading: {
    baseStyle: {
      fontFamily: 'heading',
      fontWeight: 'bold',
    },
  },
  Text: {
    baseStyle: {
      lineHeight: '1.6',
    },
  },
};

// Responsive breakpoints for mobile/tablet-first design
const breakpoints = {
  base: '0px',
  sm: '480px', // Small mobile
  md: '768px', // Tablet portrait
  lg: '992px', // Tablet landscape
  xl: '1280px', // Desktop
  '2xl': '1536px', // Large desktop
};

// Global styles
const styles = {
  global: {
    body: {
      bg: 'gray.50',
      color: 'gray.800',
    },
    '*::placeholder': {
      color: 'gray.400',
    },
    '*, *::before, *::after': {
      borderColor: 'gray.200',
    },
  },
};

// Extended theme
const theme = extendTheme({
  config,
  colors,
  fonts,
  fontSizes,
  space,
  components,
  breakpoints,
  styles,
  shadows: {
    outline: '0 0 0 3px rgba(33, 150, 243, 0.6)',
  },
  radii: {
    xl: '1rem',
    '2xl': '1.5rem',
  },
});

export default theme;
