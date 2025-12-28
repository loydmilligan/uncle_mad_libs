/**
 * Asset types for Uncle Mad Libs
 * Individual media assets (videos, images, audio) for story books
 */

import { AssetType } from './storybook';

// Asset creation request
export interface AssetCreateRequest {
  asset_type: AssetType;
  asset_url: string;
  thumbnail_url?: string;
  position: number;
  duration?: number; // seconds
  title?: string;
  caption?: string;
  video_id?: string;
  submission_id?: string;
  generation_prompt?: string;
  generation_params?: Record<string, any>;
}

// Asset update request
export interface AssetUpdateRequest {
  position?: number;
  title?: string;
  caption?: string;
  thumbnail_url?: string;
}

// Asset response (full details)
export interface Asset {
  id: string;
  storybook_id: string;
  video_id?: string;
  submission_id?: string;
  asset_type: AssetType;
  asset_url: string;
  thumbnail_url?: string;
  position: number;
  duration?: number; // seconds
  title?: string;
  caption?: string;
  generation_prompt?: string;
  generation_params?: Record<string, any>;
  extra_metadata?: Record<string, any>;
  created_at: string;
  updated_at: string;
}

// Asset list response
export interface AssetListResponse {
  assets: Asset[];
  total: number;
}

// Helper types for different asset types
export interface VideoAsset extends Asset {
  asset_type: AssetType.VIDEO;
  video_id: string;
  duration: number;
}

export interface ImageAsset extends Asset {
  asset_type: AssetType.IMAGE | AssetType.TRANSITION_IMAGE;
  generation_prompt?: string;
}

export interface AudioAsset extends Asset {
  asset_type: AssetType.AUDIO;
  duration: number;
}

// Type guards
export function isVideoAsset(asset: Asset): asset is VideoAsset {
  return asset.asset_type === AssetType.VIDEO;
}

export function isImageAsset(asset: Asset): asset is ImageAsset {
  return (
    asset.asset_type === AssetType.IMAGE ||
    asset.asset_type === AssetType.TRANSITION_IMAGE
  );
}

export function isAudioAsset(asset: Asset): asset is AudioAsset {
  return asset.asset_type === AssetType.AUDIO;
}
