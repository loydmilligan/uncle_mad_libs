/**
 * Assemble StoryBook Page
 * Main page for Uncle Mats to assemble storybooks from completed madlibs
 */
import React, { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  Container,
  VStack,
  HStack,
  Button,
  useToast,
  Tabs,
  TabList,
  TabPanels,
  Tab,
  TabPanel,
  Modal,
  ModalOverlay,
  ModalContent,
  ModalHeader,
  ModalBody,
  ModalFooter,
  ModalCloseButton,
  useDisclosure,
  Text,
  Badge,
  Alert,
  AlertIcon,
  AlertDescription,
} from '@chakra-ui/react';
import {
  FiSave,
  FiEye,
  FiUpload,
} from 'react-icons/fi';
import { AppLayout, PageHeader } from '../../components/common/Layout';
import { TimelineEditor } from '../../components/story/TimelineEditor';
import { AssetLibrary } from '../../components/story/AssetLibrary';
import { ImageGenerator } from '../../components/story/ImageGenerator';
import { AudioRecorder } from '../../components/audio/AudioRecorder';
import { TTSGenerator } from '../../components/audio/TTSGenerator';
import { StoryBookPreview } from '../../components/story/StoryBookPreview';
import { useStorybookStore } from '../../store/storybookStore';
import {
  useStorybook,
  useUpdateTimeline,
  usePublishStorybook,
} from '../../services/storybookService';

export const AssembleStoryBook: React.FC = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { storybookId } = useParams<{ storybookId: string }>();

  const {
    currentStorybook,
    assets,
    timeline,
    isEditingTimeline,
    isGeneratingImage,
    isUploadingNarration,
    isPublishing,
    setCurrentStorybook,
    setTimeline,
  } = useStorybookStore();

  const [activeTab, setActiveTab] = useState(0);
  const [selectedAssetId, setSelectedAssetId] = useState<string | null>(null);

  const {
    isOpen: isPreviewOpen,
    onOpen: onPreviewOpen,
    onClose: onPreviewClose,
  } = useDisclosure();

  const {
    isOpen: isPublishOpen,
    onOpen: onPublishOpen,
    onClose: onPublishClose,
  } = useDisclosure();

  // Load storybook data
  const { data: storybook, isLoading: isLoadingStorybook } = useStorybook(
    storybookId || null,
    true
  );

  const updateTimelineMutation = useUpdateTimeline();
  const publishStorybookMutation = usePublishStorybook();

  // Set current storybook when loaded
  useEffect(() => {
    if (storybook && 'id' in storybook) {
      setCurrentStorybook(storybook as any);
    }
  }, [storybook, setCurrentStorybook]);

  // Handle timeline save
  const handleSaveTimeline = async () => {
    if (!storybookId || !timeline) return;

    try {
      await updateTimelineMutation.mutateAsync({
        storybookId,
        data: { timeline },
      });

      toast({
        title: 'Timeline saved',
        description: 'Your changes have been saved successfully',
        status: 'success',
        duration: 3000,
      });
    } catch (error) {
      toast({
        title: 'Save failed',
        description: error instanceof Error ? error.message : 'Failed to save timeline',
        status: 'error',
        duration: 5000,
      });
    }
  };

  // Handle publish storybook
  const handlePublish = async () => {
    if (!storybookId) return;

    try {
      await publishStorybookMutation.mutateAsync({
        storybookId,
        data: { confirm: true },
      });

      toast({
        title: 'Storybook published',
        description: 'Your storybook is now available to all Libbers!',
        status: 'success',
        duration: 5000,
      });

      onPublishClose();
      navigate('/uncle-mat/storybooks');
    } catch (error) {
      toast({
        title: 'Publish failed',
        description: error instanceof Error ? error.message : 'Failed to publish storybook',
        status: 'error',
        duration: 5000,
      });
    }
  };

  // Handle asset added to timeline
  const handleAddAssetToTimeline = (assetId: string) => {
    const asset = assets.find((a) => a.id === assetId);
    if (!asset || !timeline) return;

    const newSegment = {
      asset_id: assetId,
      start_time: timeline.total_duration,
      duration: asset.duration || 5,
      asset_type: asset.asset_type,
      transition: 'cut' as const,
    };

    const updatedTimeline = {
      segments: [...timeline.segments, newSegment],
      total_duration: timeline.total_duration + newSegment.duration,
    };

    setTimeline(updatedTimeline);
    toast({
      title: 'Asset added',
      description: 'Asset added to timeline',
      status: 'info',
      duration: 2000,
    });
  };

  // Check if ready to publish
  const canPublish =
    currentStorybook &&
    currentStorybook.status === 'assembled' &&
    timeline &&
    timeline.segments.length > 0 &&
    currentStorybook.narration_url;

  if (isLoadingStorybook) {
    return (
      <AppLayout>
        <Container maxW="container.xl" py={8}>
          <Text>Loading storybook...</Text>
        </Container>
      </AppLayout>
    );
  }

  if (!currentStorybook) {
    return (
      <AppLayout>
        <Container maxW="container.xl" py={8}>
          <Alert status="error">
            <AlertIcon />
            <AlertDescription>Storybook not found</AlertDescription>
          </Alert>
        </Container>
      </AppLayout>
    );
  }

  return (
    <AppLayout>
      <Container maxW="container.xl" py={4}>
        <VStack spacing={6} align="stretch">
          {/* Page Header */}
          <PageHeader
            title={currentStorybook.title || 'Assemble Storybook'}
            subtitle="Create a complete storybook with video, images, and narration"
            action={
              <HStack spacing={2}>
                <Badge colorScheme="blue" fontSize="md" px={3} py={1}>
                  {currentStorybook.status}
                </Badge>
                <Button
                  leftIcon={<FiEye />}
                  onClick={onPreviewOpen}
                  colorScheme="purple"
                  isDisabled={!timeline || timeline.segments.length === 0}
                >
                  Preview
                </Button>
                <Button
                  leftIcon={<FiSave />}
                  onClick={handleSaveTimeline}
                  isLoading={updateTimelineMutation.isPending}
                  isDisabled={!timeline}
                >
                  Save
                </Button>
                <Button
                  leftIcon={<FiUpload />}
                  onClick={onPublishOpen}
                  colorScheme="green"
                  isDisabled={!canPublish}
                >
                  Publish
                </Button>
              </HStack>
            }
          />

          {/* Main Content Tabs */}
          <Tabs index={activeTab} onChange={setActiveTab} colorScheme="blue">
            <TabList>
              <Tab>Timeline</Tab>
              <Tab>Assets</Tab>
              <Tab>Add Image</Tab>
              <Tab>Record Audio</Tab>
              <Tab>Generate TTS</Tab>
            </TabList>

            <TabPanels>
              {/* Timeline Tab */}
              <TabPanel>
                <VStack spacing={4} align="stretch">
                  <TimelineEditor
                    timeline={timeline}
                    assets={assets}
                    onTimelineChange={setTimeline}
                    currentPosition={0}
                    isEditing={isEditingTimeline}
                  />
                </VStack>
              </TabPanel>

              {/* Assets Tab */}
              <TabPanel>
                <AssetLibrary
                  assets={assets}
                  selectedAssetId={selectedAssetId}
                  onSelectAsset={setSelectedAssetId}
                  onAddToTimeline={handleAddAssetToTimeline}
                  canEdit={true}
                />
              </TabPanel>

              {/* Image Generation Tab */}
              <TabPanel>
                <ImageGenerator
                  storybookId={storybookId!}
                  position={timeline?.segments.length || 0}
                  isGenerating={isGeneratingImage}
                />
              </TabPanel>

              {/* Audio Recording Tab */}
              <TabPanel>
                <AudioRecorder
                  storybookId={storybookId!}
                  isUploading={isUploadingNarration}
                />
              </TabPanel>

              {/* TTS Generation Tab */}
              <TabPanel>
                <TTSGenerator storybookId={storybookId!} isGenerating={isUploadingNarration} />
              </TabPanel>
            </TabPanels>
          </Tabs>

          {/* Helpful Tips */}
          <Alert status="info">
            <AlertIcon />
            <VStack align="start" spacing={1} fontSize="sm">
              <Text fontWeight="bold">Assembly Tips:</Text>
              <Text>
                1. Add all video submissions and images to your timeline in the desired order
              </Text>
              <Text>2. Generate transition images to create smooth scene changes</Text>
              <Text>3. Record your narration or use TTS to add voice-over</Text>
              <Text>4. Preview your storybook before publishing to all Libbers</Text>
            </VStack>
          </Alert>
        </VStack>
      </Container>

      {/* Preview Modal */}
      <Modal isOpen={isPreviewOpen} onClose={onPreviewClose} size="6xl">
        <ModalOverlay />
        <ModalContent maxW="90vw">
          <ModalHeader>Storybook Preview</ModalHeader>
          <ModalCloseButton />
          <ModalBody p={0}>
            {currentStorybook && (
              <StoryBookPreview
                storybook={currentStorybook}
                autoPlay={false}
                showControls={true}
              />
            )}
          </ModalBody>
        </ModalContent>
      </Modal>

      {/* Publish Confirmation Modal */}
      <Modal isOpen={isPublishOpen} onClose={onPublishClose}>
        <ModalOverlay />
        <ModalContent>
          <ModalHeader>Publish Storybook</ModalHeader>
          <ModalCloseButton />
          <ModalBody>
            <VStack spacing={4} align="start">
              <Text>
                Are you ready to publish this storybook? Once published, all Libbers in your group
                will be able to view it.
              </Text>
              <Alert status="warning" fontSize="sm">
                <AlertIcon />
                <AlertDescription>
                  Make sure you've previewed the storybook and are satisfied with the final result
                  before publishing.
                </AlertDescription>
              </Alert>
            </VStack>
          </ModalBody>
          <ModalFooter>
            <Button variant="ghost" mr={3} onClick={onPublishClose}>
              Cancel
            </Button>
            <Button
              colorScheme="green"
              onClick={handlePublish}
              isLoading={publishStorybookMutation.isPending || isPublishing}
              leftIcon={<FiUpload />}
            >
              Publish Now
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
    </AppLayout>
  );
};
