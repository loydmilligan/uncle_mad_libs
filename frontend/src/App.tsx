import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link, Navigate } from 'react-router-dom';
import {
  Box,
  Container,
  Heading,
  VStack,
  Text,
} from '@chakra-ui/react';
import { useAuthStore } from './store/authStore';
import { Navigation } from './components/common/Navigation';
import { MobileMenu } from './components/common/MobileMenu';

// Uncle Mat pages
import UncleMatDashboard from './pages/uncle-mat/Dashboard';
import CreateStoryPage from './pages/uncle-mat/CreateStory';
import DraftStoriesPage from './pages/uncle-mat/DraftStories';
import EditStoryPage from './pages/uncle-mat/EditStory';
import MadlibizeStoryPage from './pages/uncle-mat/MadlibizeStory';
import ReviewSubmissionsPage from './pages/uncle-mat/ReviewSubmissions';

// Libber pages
import LibberDashboard from './pages/libber/Dashboard';
import LearningSessionPage from './pages/libber/LearningSession';
import SessionCompletePage from './pages/libber/SessionComplete';
import MyVideosPage from './pages/libber/MyVideos';
import ViewVideoPage from './pages/libber/ViewVideo';
import FeedbackPage from './pages/libber/Feedback';

// Shared pages
import LoginPage from './pages/shared/Login';
import RegisterPage from './pages/shared/Register';
import NotificationsPage from './pages/shared/Notifications';
import GroupsPage from './pages/shared/Groups';
import GroupDetailsPage from './pages/shared/GroupDetails';

/**
 * Root redirect component - sends users to their role-specific dashboard
 */
function RootRedirect() {
  const { user, isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  // Redirect to role-specific dashboard
  if (user?.role === 'uncle_mat') {
    return <Navigate to="/uncle-mat/dashboard" replace />;
  } else {
    return <Navigate to="/libber/dashboard" replace />;
  }
}


function App() {
  return (
    <Router>
      <Box minH="100vh" bg="gray.50">
        {/* Desktop Navigation - hidden on mobile */}
        <Box display={{ base: 'none', md: 'block' }}>
          <Navigation />
        </Box>

        {/* Main Content Area */}
        <Routes>
          {/* Root redirect - sends to role-specific dashboard */}
          <Route path="/" element={<RootRedirect />} />

          {/* Auth Routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          {/* Shared Routes */}
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/groups" element={<GroupsPage />} />
          <Route path="/groups/:groupId" element={<GroupDetailsPage />} />

          {/* Uncle Mat Routes */}
          <Route path="/uncle-mat/dashboard" element={<UncleMatDashboard />} />
          <Route path="/uncle-mat/create-story" element={<CreateStoryPage />} />
          <Route path="/uncle-mat/draft-stories" element={<DraftStoriesPage />} />
          <Route path="/uncle-mat/edit-story/:id" element={<EditStoryPage />} />
          <Route path="/uncle-mat/madlibize/:id" element={<MadlibizeStoryPage />} />
          <Route path="/uncle-mat/review-submissions" element={<ReviewSubmissionsPage />} />

          {/* Libber Routes */}
          <Route path="/libber/dashboard" element={<LibberDashboard />} />
          <Route path="/libber/learning-session" element={<LearningSessionPage />} />
          <Route path="/libber/learning-session/:sessionId/complete" element={<SessionCompletePage />} />
          <Route path="/libber/my-videos" element={<MyVideosPage />} />
          <Route path="/libber/videos/:videoId" element={<ViewVideoPage />} />
          <Route path="/libber/my-storybooks" element={<MyStorybooksPlaceholder />} />
          <Route path="/libber/feedback" element={<FeedbackPage />} />
        </Routes>

        {/* Mobile Menu - shown only on mobile */}
        <MobileMenu />
      </Box>
    </Router>
  );
}

/**
 * Placeholder for My Storybooks page (Libber)
 */
function MyStorybooksPlaceholder() {
  return (
    <Container maxW="container.xl" py={10}>
      <VStack spacing={4} align="stretch">
        <Heading size="xl">My Storybooks</Heading>
        <Text color="gray.600">
          Your completed storybooks will appear here.
        </Text>
      </VStack>
    </Container>
  );
}

export default App;
