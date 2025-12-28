# Stories API Contract

**Domain**: Story Creation & Madlibization
**User Stories**: P1 (Story Creation), P2 (Madlibization)
**Version**: v1

## Endpoints

### Story Management

#### POST /stories

Create a new story using AI chat.

**Authentication**: Required (Uncle Mat only)

**Request Body**:
```json
{
  "group_id": "uuid",
  "title": "string (3-100 chars)",
  "story_type": "fairy_tale | moral_story | short_story",
  "ai_prompt": "string (description of desired story)",
  "generation_params": {
    "length": "short | medium | long",
    "age_appropriate": "5-10",
    "themes": ["friendship", "courage"]
  }
}
```

**Response**: `201 Created`
```json
{
  "id": "uuid",
  "group_id": "uuid",
  "created_by": "uuid",
  "title": "string",
  "story_type": "fairy_tale",
  "story_text": "Once upon a time...",
  "story_elements": {
    "characters": [
      {
        "name": "Luna",
        "role": "main",
        "description": "A brave young fox"
      }
    ],
    "setting": {
      "time": "twilight",
      "place": "enchanted forest",
      "atmosphere": "mysterious"
    },
    "plot": {
      "beginning": "...",
      "middle": "...",
      "end": "..."
    },
    "moral": "Courage helps us face our fears",
    "style": "whimsical",
    "themes": ["courage", "friendship"]
  },
  "status": "draft",
  "created_at": "2025-12-22T10:00:00Z",
  "updated_at": "2025-12-22T10:00:00Z"
}
```

**Errors**:
- `400` - Invalid story type or missing required fields
- `403` - User is not Uncle Mat role
- `404` - Group not found or user not member
- `422` - AI generation failed (retry or provide more specific prompt)

---

#### GET /stories/{story_id}

Retrieve a specific story.

**Authentication**: Required (Group member)

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "group_id": "uuid",
  "created_by": {
    "id": "uuid",
    "display_name": "Uncle Matt",
    "avatar_url": "..."
  },
  "title": "string",
  "story_type": "fairy_tale",
  "story_text": "...",
  "story_elements": {...},
  "status": "finalized",
  "created_at": "2025-12-22T10:00:00Z",
  "updated_at": "2025-12-22T10:15:00Z",
  "finalized_at": "2025-12-22T10:15:00Z"
}
```

**Errors**:
- `403` - User not member of story's group
- `404` - Story not found

---

#### PATCH /stories/{story_id}

Update story text or elements.

**Authentication**: Required (Uncle Mat who created story)

**Request Body** (partial update):
```json
{
  "title": "string (optional)",
  "story_text": "string (optional)",
  "story_elements": {
    "characters": [...],  // optional
    "setting": {...},     // optional
    "plot": {...},        // optional
    "moral": "string",    // optional
    "style": "string",    // optional
    "themes": [...]       // optional
  }
}
```

**Response**: `200 OK` (updated story object)

**Errors**:
- `403` - Not the creator or story already madlibized
- `404` - Story not found
- `422` - Validation errors

---

#### POST /stories/{story_id}/finalize

Mark story as finalized and ready for madlibization.

**Authentication**: Required (Uncle Mat who created story)

**Request Body**: None

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "status": "finalized",
  "finalized_at": "2025-12-22T10:15:00Z"
}
```

**Errors**:
- `400` - Story already finalized or madlibized
- `403` - Not the creator
- `404` - Story not found

---

#### GET /groups/{group_id}/stories

List all stories in a group.

**Authentication**: Required (Group member)

**Query Parameters**:
- `status`: Filter by status (optional)
- `story_type`: Filter by type (optional)
- `page`: Page number (default: 1)
- `per_page`: Items per page (default: 20)

**Response**: `200 OK`
```json
{
  "data": [
    {
      "id": "uuid",
      "title": "string",
      "story_type": "fairy_tale",
      "status": "finalized",
      "created_by": {
        "id": "uuid",
        "display_name": "Uncle Matt"
      },
      "created_at": "2025-12-22T10:00:00Z",
      "preview": "First 100 characters..."
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 20,
    "total_pages": 3,
    "total_items": 52
  }
}
```

---

### Madlibization

#### POST /madlibs/stories/{story_id}/analyze

Analyze a finalized story for blank suggestions.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "min_blanks": 10,
  "max_blanks": 20,
  "include_relational": true
}
```

**Response**: `200 OK`
```json
{
  "story_id": "uuid",
  "story_title": "string",
  "suggestions": [
    {
      "position": 45,
      "original_word": "beautiful",
      "blank_type": "adjective",
      "context_before": "the forest was",
      "context_after": "and mysterious",
      "ai_rationale": "Good adjective choice for variety"
    }
  ],
  "total_suggestions": 15,
  "relational_count": 2,
  "traditional_count": 13
}
```

**Errors**:
- `400` - Story not finalized
- `403` - User not Uncle Mat or not owner
- `404` - Story not found

---

#### POST /madlibs

Create a mad lib for a finalized story.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "story_id": "uuid",
  "group_id": "uuid"
}
```

**Response**: `201 Created` (MadLibResponse)

**Errors**:
- `400` - Story not finalized or mad lib already exists
- `403` - User not Uncle Mat or not owner
- `404` - Story not found

---

#### GET /madlibs/{madlib_id}

Get mad lib details.

**Authentication**: Required (Group member)

**Response**: `200 OK` (MadLibResponse)

**Errors**:
- `404` - Mad lib not found

---

#### PUT /madlibs/{madlib_id}/blanks

Create/update blanks for the mad lib.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "blanks": [
    {
      "position_in_story": 45,
      "original_word": "beautiful",
      "blank_type": "adjective",
      "context_before": "the forest was",
      "context_after": "and mysterious",
      "hint": "something that looks nice",
      "reference_word": null,
      "reference_position": null
    }
  ]
}
```

**Response**: `200 OK`
```json
{
  "created": 12,
  "updated": 0,
  "errors": [],
  "total_blanks": 12
}
```

**Errors**:
- `400` - Mad lib not editable or invalid blank data
- `403` - User not Uncle Mat or not owner
- `404` - Mad lib not found

---

#### POST /madlibs/{madlib_id}/submit

Submit the mad lib to make it available for Libbers.

**Authentication**: Required (Uncle Mat)

**Request Body**: None

**Response**: `200 OK` (MadLibResponse)

**Errors**:
- `400` - Not enough blanks (minimum 3) or mad lib already submitted
- `403` - User not Uncle Mat or not owner
- `404` - Mad lib not found

---

#### GET /madlibs

List mad libs with filters and pagination.

**Authentication**: Required (Group member)

**Query Parameters**:
- `group_id`: Filter by group (optional)
- `status`: Filter by status (optional)
- `page`: Page number (default: 1)
- `per_page`: Items per page (default: 50, max: 100)

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "story_id": "uuid",
      "story_title": "string",
      "story_type": "fairy_tale",
      "total_blanks": 12,
      "blanks_completed": 5,
      "status": "in_progress",
      "submitted_at": "2025-12-22T11:30:00Z",
      "created_at": "2025-12-22T11:00:00Z",
      "updated_at": "2025-12-22T11:30:00Z"
    }
  ],
  "total": 1,
  "page": 1,
  "per_page": 50
}
```

---

## Webhooks

### POST /webhooks/ai-story-complete

Callback for async AI story generation.

**Headers**:
- `X-Webhook-Signature`: HMAC signature for verification

**Request Body**:
```json
{
  "request_id": "uuid",
  "story_id": "uuid",
  "status": "completed | failed",
  "story_data": {
    "story_text": "...",
    "story_elements": {...}
  },
  "error_message": "..." // if failed
}
```

**Response**: `200 OK`

---

### POST /webhooks/ai-madlib-suggestions

Callback for async madlibization analysis.

**Headers**:
- `X-Webhook-Signature`: HMAC signature

**Request Body**:
```json
{
  "request_id": "uuid",
  "mad_lib_id": "uuid",
  "status": "completed | failed",
  "suggestions": [
    {
      "position": 45,
      "original_word": "beautiful",
      "part_of_speech": "adjective",
      "confidence": 0.92,
      "ai_rationale": "..."
    }
  ]
}
```

**Response**: `200 OK`

---

## Business Rules

### Story Creation (FR-004, FR-006-011)
- Only Uncle Mats can create stories
- Stories must belong to a group
- AI-generated stories must include all story elements
- Uncle Mats can edit until finalized

### Madlibization (FR-012-017)
- Only finalized stories can be madlibized
- Minimum 3 blanks required (one session worth)
- Each blank must have part of speech labeled
- Blanks shown with surrounding context
- Once submitted, blanks cannot be modified
- Notifications sent to all Libbers in group upon submission

### Validation Rules
- Story text: 100-10,000 characters
- Title: 3-100 characters
- Blank position must be valid word boundary
- Part of speech must be supported enum value
- Hints (if provided): 5-100 characters

---

## Rate Limits

- Story creation: 10 per hour per user
- Madlibization: 5 per hour per user
- Blank operations: 100 per hour per user

---

## Caching Strategy

- Story lists: Cache for 5 minutes (invalidate on create/update)
- Individual stories: Cache for 15 minutes (invalidate on update)
- Mad lib suggestions: No cache (always fresh AI analysis)
- Mad lib details: Cache for 5 minutes (invalidate on blank changes)

---

## Real-time Updates

Use Server-Sent Events (SSE) for real-time notifications:

```
GET /sse/madlibs/{madlib_id}
```

Events:
- `blank_added`: New blank created
- `blank_removed`: Blank deleted
- `mad_lib_submitted`: Mad lib made available
- `submission_received`: New Libber submission
