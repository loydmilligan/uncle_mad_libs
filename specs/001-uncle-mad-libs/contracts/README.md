# API Contracts: Uncle Mad Libs

**Feature**: 001-uncle-mad-libs
**Date**: 2025-12-22
**API Version**: v1

## Overview

This directory contains API contract specifications for the Uncle Mad Libs backend API. The API follows REST principles with JSON request/response payloads.

## Contract Files

1. **auth-api.md** - Authentication & user management endpoints
2. **groups-api.md** - Group creation and membership management
3. **stories-api.md** - Story creation, editing, and madlibization
4. **sessions-api.md** - Learning sessions and Libber interactions
5. **submissions-api.md** - Word submissions, videos, and feedback
6. **storybooks-api.md** - Story book assembly and publishing
7. **notifications-api.md** - Notification management

## Base URL

```
Production:  https://api.uncle-mad-libs.com/v1
Development: http://localhost:8000/v1
```

## Authentication

All authenticated endpoints require a Bearer token in the Authorization header:

```
Authorization: Bearer <jwt_token>
```

JWT tokens are obtained through the `/auth/login` endpoint and contain:
- `user_id`: UUID
- `role`: 'uncle_mat' | 'libber'
- `exp`: Expiration timestamp

## Common Response Codes

- `200 OK` - Successful GET request
- `201 Created` - Successful POST request creating a resource
- `204 No Content` - Successful DELETE request
- `400 Bad Request` - Invalid request data
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Insufficient permissions for action
- `404 Not Found` - Resource not found
- `422 Unprocessable Entity` - Validation error
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

## Error Response Format

All error responses follow this structure:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request data",
    "details": [
      {
        "field": "email",
        "issue": "Invalid email format"
      }
    ]
  }
}
```

## Pagination

List endpoints support pagination with query parameters:

- `page`: Page number (default: 1)
- `per_page`: Items per page (default: 20, max: 100)

Response includes pagination metadata:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total_pages": 5,
    "total_items": 95
  }
}
```

## Rate Limiting

- Authenticated: 1000 requests/hour
- Unauthenticated: 100 requests/hour
- Rate limit headers included in all responses:
  - `X-RateLimit-Limit`
  - `X-RateLimit-Remaining`
  - `X-RateLimit-Reset`

## Webhooks

For external services (video generation, speech processing), the API provides webhook endpoints:

- `POST /webhooks/video-complete` - Video generation completion
- `POST /webhooks/moderation-result` - Content moderation result

Webhooks require HMAC signature verification.

## Data Types

### Common Enums

```typescript
// User roles
type UserRole = 'uncle_mat' | 'libber';

// Story types
type StoryType = 'fairy_tale' | 'moral_story' | 'short_story';

// Parts of speech
type PartOfSpeech = 'noun' | 'verb' | 'adjective' | 'adverb' | 'pronoun' | 'other';

// Input methods
type InputMethod = 'voice' | 'text';

// Moderation status
type ModerationStatus = 'pending' | 'approved' | 'flagged' | 'rejected';

// Various status enums
type StoryStatus = 'draft' | 'finalized' | 'madlibized' | 'completed';
type MadLibStatus = 'draft' | 'submitted' | 'in_progress' | 'completed';
type SessionStatus = 'pending' | 'in_progress' | 'completed' | 'abandoned';
type VideoStatus = 'pending' | 'processing' | 'completed' | 'failed';
```

### Common Objects

```typescript
// User object (minimal)
interface UserSummary {
  id: string;
  display_name: string;
  avatar_url?: string;
  role: UserRole;
}

// Story elements structure
interface StoryElements {
  characters: Array<{
    name: string;
    role: 'main' | 'antagonist' | 'supporting';
    description: string;
  }>;
  setting: {
    time: string;
    place: string;
    atmosphere: string;
  };
  plot: {
    beginning: string;
    middle: string;
    end: string;
  };
  moral: string;
  style: string;
  themes: string[];
}
```

## Versioning

API versioned via URL path (`/v1/`, `/v2/`, etc.). Breaking changes trigger major version increment.

**Current Version**: v1
**Stability**: Development (subject to change)

## OpenAPI Specification

Full OpenAPI 3.0 specification available at: `/openapi.json`

Interactive API documentation (Swagger UI): `/docs`
