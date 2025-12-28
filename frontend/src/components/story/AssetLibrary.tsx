/**
 * Asset Library Component
 * Displays and manages assets available for storybook assembly
 */
import React, { useState } from 'react';
import {
  Box,
  VStack,
  HStack,
  SimpleGrid,
  Text,
  Button,
  IconButton,
  Image,
  Badge,
  Select,
  Input,
  InputGroup,
  InputLeftElement,
  useColorModeValue,
  Menu,
  MenuButton,
  MenuList,
  MenuItem,
} from '@chakra-ui/react';
import {
  FiPlus,
  FiTrash2,
  FiEdit2,
  FiSearch,
  FiVideo,
  FiImage,
  FiMusic,
  FiClock,
  FiMoreVertical,
} from 'react-icons/fi';
import { StoryBookAsset, AssetType } from '../../../../shared/types';

export interface AssetLibraryProps {
  /** Assets to display */
  assets: StoryBookAsset[];
  /** Currently selected asset ID */
  selectedAssetId?: string | null;
  /** Callback when asset is selected */
  onSelectAsset?: (assetId: string) => void;
  /** Callback when asset is added to timeline */
  onAddToTimeline?: (assetId: string) => void;
  /** Callback when asset is deleted */
  onDeleteAsset?: (assetId: string) => void;
  /** Callback when asset is edited */
  onEditAsset?: (assetId: string) => void;
  /** Loading state */
  isLoading?: boolean;
  /** Whether editing is enabled */
  canEdit?: boolean;
}

export const AssetLibrary: React.FC<AssetLibraryProps> = ({
  assets,
  selectedAssetId,
  onSelectAsset,
  onAddToTimeline,
  onDeleteAsset,
  onEditAsset,
  isLoading = false,
  canEdit = true,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState<AssetType | 'all'>('all');
  const [sortBy, setSortBy] = useState<'position' | 'title' | 'duration'>('position');

  const bgColor = useColorModeValue('white', 'gray.800');
  const borderColor = useColorModeValue('gray.200', 'gray.600');
  const hoverBg = useColorModeValue('gray.50', 'gray.700');
  const selectedBg = useColorModeValue('blue.50', 'blue.900');

  // Filter and sort assets
  const filteredAssets = assets
    .filter((asset) => {
      // Filter by type
      if (filterType !== 'all' && asset.asset_type !== filterType) {
        return false;
      }

      // Filter by search query
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        return (
          asset.title?.toLowerCase().includes(query) ||
          asset.caption?.toLowerCase().includes(query)
        );
      }

      return true;
    })
    .sort((a, b) => {
      switch (sortBy) {
        case 'title':
          return (a.title || '').localeCompare(b.title || '');
        case 'duration':
          return (b.duration || 0) - (a.duration || 0);
        case 'position':
        default:
          return a.position - b.position;
      }
    });

  // Get icon for asset type
  const getAssetIcon = (type: AssetType) => {
    switch (type) {
      case AssetType.VIDEO:
        return FiVideo;
      case AssetType.IMAGE:
      case AssetType.TRANSITION_IMAGE:
        return FiImage;
      case AssetType.AUDIO:
        return FiMusic;
      default:
        return FiImage;
    }
  };

  // Get color scheme for asset type
  const getAssetColorScheme = (type: AssetType): string => {
    switch (type) {
      case AssetType.VIDEO:
        return 'purple';
      case AssetType.IMAGE:
        return 'blue';
      case AssetType.TRANSITION_IMAGE:
        return 'cyan';
      case AssetType.AUDIO:
        return 'green';
      default:
        return 'gray';
    }
  };

  // Format duration
  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '--';
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Get asset type label
  const getAssetTypeLabel = (type: AssetType): string => {
    switch (type) {
      case AssetType.VIDEO:
        return 'Video';
      case AssetType.IMAGE:
        return 'Image';
      case AssetType.TRANSITION_IMAGE:
        return 'Transition';
      case AssetType.AUDIO:
        return 'Audio';
      default:
        return 'Unknown';
    }
  };

  if (isLoading) {
    return (
      <Box p={4} bg={bgColor} borderRadius="md" border="1px" borderColor={borderColor}>
        <Text>Loading assets...</Text>
      </Box>
    );
  }

  return (
    <VStack spacing={4} align="stretch">
      {/* Header */}
      <HStack justify="space-between">
        <HStack spacing={2}>
          <Text fontWeight="bold">Asset Library</Text>
          <Badge colorScheme="blue">{filteredAssets.length} assets</Badge>
        </HStack>
      </HStack>

      {/* Search and Filters */}
      <HStack spacing={2}>
        <InputGroup flex={1}>
          <InputLeftElement pointerEvents="none">
            <FiSearch color="gray" />
          </InputLeftElement>
          <Input
            placeholder="Search assets..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </InputGroup>

        <Select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value as AssetType | 'all')}
          maxW="150px"
        >
          <option value="all">All Types</option>
          <option value={AssetType.VIDEO}>Videos</option>
          <option value={AssetType.IMAGE}>Images</option>
          <option value={AssetType.TRANSITION_IMAGE}>Transitions</option>
          <option value={AssetType.AUDIO}>Audio</option>
        </Select>

        <Select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as 'position' | 'title' | 'duration')}
          maxW="150px"
        >
          <option value="position">Position</option>
          <option value="title">Title</option>
          <option value="duration">Duration</option>
        </Select>
      </HStack>

      {/* Asset Grid */}
      {filteredAssets.length === 0 ? (
        <Box p={8} textAlign="center" bg={hoverBg} borderRadius="md">
          <Text color="gray.500">
            {searchQuery || filterType !== 'all'
              ? 'No assets match your filters'
              : 'No assets available'}
          </Text>
        </Box>
      ) : (
        <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} spacing={4}>
          {filteredAssets.map((asset) => {
            const Icon = getAssetIcon(asset.asset_type);
            const isSelected = selectedAssetId === asset.id;

            return (
              <Box
                key={asset.id}
                bg={isSelected ? selectedBg : bgColor}
                border="2px"
                borderColor={isSelected ? 'blue.500' : borderColor}
                borderRadius="md"
                overflow="hidden"
                cursor="pointer"
                onClick={() => onSelectAsset?.(asset.id)}
                _hover={{ bg: isSelected ? selectedBg : hoverBg }}
                transition="all 0.2s"
              >
                {/* Thumbnail */}
                {asset.thumbnail_url ? (
                  <Image
                    src={asset.thumbnail_url}
                    alt={asset.title || 'Asset'}
                    h="150px"
                    w="full"
                    objectFit="cover"
                  />
                ) : (
                  <Box
                    h="150px"
                    bg={hoverBg}
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                  >
                    <Icon size={48} opacity={0.3} />
                  </Box>
                )}

                {/* Asset Info */}
                <VStack p={3} spacing={2} align="stretch">
                  <HStack justify="space-between">
                    <Badge colorScheme={getAssetColorScheme(asset.asset_type)} fontSize="xs">
                      {getAssetTypeLabel(asset.asset_type)}
                    </Badge>
                    {asset.duration && (
                      <HStack spacing={1} fontSize="xs" color="gray.500">
                        <FiClock size={12} />
                        <Text>{formatDuration(asset.duration)}</Text>
                      </HStack>
                    )}
                  </HStack>

                  <Text fontWeight="bold" fontSize="sm" noOfLines={1}>
                    {asset.title || 'Untitled Asset'}
                  </Text>

                  {asset.caption && (
                    <Text fontSize="xs" color="gray.500" noOfLines={2}>
                      {asset.caption}
                    </Text>
                  )}

                  {/* Actions */}
                  <HStack spacing={2} pt={2}>
                    {onAddToTimeline && (
                      <Button
                        size="sm"
                        leftIcon={<FiPlus />}
                        colorScheme="blue"
                        onClick={(e) => {
                          e.stopPropagation();
                          onAddToTimeline(asset.id);
                        }}
                        flex={1}
                      >
                        Add to Timeline
                      </Button>
                    )}

                    {canEdit && (
                      <Menu>
                        <MenuButton
                          as={IconButton}
                          aria-label="Asset options"
                          icon={<FiMoreVertical />}
                          size="sm"
                          variant="ghost"
                          onClick={(e) => e.stopPropagation()}
                        />
                        <MenuList>
                          {onEditAsset && (
                            <MenuItem
                              icon={<FiEdit2 />}
                              onClick={(e) => {
                                e.stopPropagation();
                                onEditAsset(asset.id);
                              }}
                            >
                              Edit Details
                            </MenuItem>
                          )}
                          {onDeleteAsset && (
                            <MenuItem
                              icon={<FiTrash2 />}
                              color="red.500"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteAsset(asset.id);
                              }}
                            >
                              Delete
                            </MenuItem>
                          )}
                        </MenuList>
                      </Menu>
                    )}
                  </HStack>
                </VStack>
              </Box>
            );
          })}
        </SimpleGrid>
      )}
    </VStack>
  );
};
