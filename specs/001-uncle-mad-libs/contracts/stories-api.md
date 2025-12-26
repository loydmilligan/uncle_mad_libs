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

#### POST /stories/{story_id}/madlibi ze

Start madlibization workflow for finalized story.

**Authentication**: Required (Uncle Mat)

**Request Body**: None

**Response**: `201 Created`
```json
{
  "mad_lib_id": "uuid",
  "story_id": "uuid",
  "status": "draft",
  "suggested_blanks": [
    {
      "position": 45,
      "original_word": "beautiful",
      "part_of_speech": "adjective",
      "context_before": "the forest was",
      "context_after": "and mysterious",
      "ai_rationale": "Good adjective choice for variety"
    },
    {
      "position": 123,
      "original_word": "ran",
      "part_of_speech": "verb",
      "context_before": "Luna quickly",
      "context_after": "through the trees",
      "ai_rationale": "Action verb that kids can relate to"
    }
  ]
}
```

**Errors**:
- `400` - Story not finalized
- `403` - User not Uncle Mat
- `404` - Story not found
- `409` - Story already has a mad lib

---

#### GET /mad-libs/{mad_lib_id}/suggested-blanks

Get AI-suggested blanks for review.

**Authentication**: Required (Uncle Mat)

**Response**: `200 OK`
```json
{
  "mad_lib_id": "uuid",
  "story_id": "uuid",
  "suggestions": [
    {
      "id": "temp-uuid",  // temporary until approved
      "position": 45,
      "original_word": "beautiful",
      "part_of_speech": "adjective",
      "context_before": "...",
      "context_after": "...",
      "ai_rationale": "...",
      "confidence": 0.92
    }
  ],
  "total_suggestions": 15,
  "recommended_count": 12
}
```

---

#### POST /mad-libs/{mad_lib_id}/blanks

Add or approve blanks for the mad lib.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "blanks": [
    {
      "position": 45,
      "original_word": "beautiful",
      "part_of_speech": "adjective",
      "hint": "something that looks nice",  // optional
      "educational_content": {  // optional, auto-generated if not provided
        "definition": "...",
        "examples": ["...", "..."],
        "mini_game_type": "matching",
        "mini_game_data": {...}
      }
    }
  ],
  "action": "add | replace"  // add new blanks or replace all
}
```

**Response**: `201 Created` or `200 OK`
```json
{
  "mad_lib_id": "uuid",
  "total_blanks": 12,
  "blanks": [
    {
      "id": "uuid",
      "position": 45,
      "original_word": "beautiful",
      "part_of_speech": "adjective",
      "context_before": "...",
      "context_after": "...",
      "hint": "...",
      "status": "pending",
      "created_at": "2025-12-22T11:00:00Z"
    }
  ]
}
```

**Errors**:
- `400` - Invalid part of speech or position
- `403` - User not Uncle Mat
- `422` - Position conflicts with existing blank

---

#### DELETE /mad-libs/{mad_lib_id}/blanks/{blank_id}

Remove a blank from the mad lib.

**Authentication**: Required (Uncle Mat)

**Response**: `204 No Content`

**Errors**:
- `400` - Mad lib already submitted
- `403` - User not Uncle Mat
- `404` - Blank not found

---

#### GET /mad-libs/{mad_lib_id}/preview

Preview the mad lib with blanks marked.

**Authentication**: Required (Group member)

**Response**: `200 OK`
```json
{
  "mad_lib_id": "uuid",
  "story_title": "string",
  "preview_text": "Once upon a time, there was a {adjective} fox named {noun}...",
  "blanks": [
    {
      "id": "uuid",
      "position": 12,
      "part_of_speech": "adjective",
      "placeholder": "{adjective}",
      "context": "...there was a ___ fox..."
    }
  ],
  "total_blanks": 12
}
```

---

#### POST /mad-libs/{mad_lib_id}/submit

Submit the mad lib to make it available for Libbers.

**Authentication**: Required (Uncle Mat)

**Request Body**: None

**Response**: `200 OK`
```json
{
  "mad_lib_id": "uuid",
  "status": "submitted",
  "submitted_at": "2025-12-22T11:30:00Z",
  "total_blanks": 12,
  "notifications_sent": 3  // number of Libbers notified
}
```

**Errors**:
- `400` - Not enough blanks (minimum 3) or mad lib already submitted
- `403` - User not Uncle Mat
- `404` - Mad lib not found

---

#### GET /mad-libs/{mad_lib_id}

Get mad lib details and progress.

**Authentication**: Required (Group member)

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "story_id": "uuid",
  "group_id": "uuid",
  "story_title": "string",
  "submitted_by": {
    "id": "uuid",
    "display_name": "Uncle Matt"
  },
  "total_blanks": 12,
  "blanks_completed": 5,
  "status": "in_progress",
  "submitted_at": "2025-12-22T11:30:00Z",
  "progress_percent": 41.67,
  "participating_libbers": [
    {
      "id": "uuid",
      "display_name": "Emma",
      "submissions_count": 2
    }
  ]
}
```

---

#### GET /mad-libs/{mad_lib_id}/blanks

Get all blanks for a mad lib.

**Authentication**: Required (Group member)

**Query Parameters**:
- `status`: Filter by status (pending, submitted, finalized)
- `part_of_speech`: Filter by part of speech

**Response**: `200 OK`
```json
{
  "mad_lib_id": "uuid",
  "blanks": [
    {
      "id": "uuid",
      "position": 45,
      "part_of_speech": "adjective",
      "context_before": "the forest was",
      "context_after": "and mysterious",
      "original_word": "beautiful",
      "hint": "something that looks nice",
      "status": "submitted",
      "final_word": "sparkly",  // if finalized
      "submissions_count": 2,    // number of Libber submissions
      "created_at": "2025-12-22T11:00:00Z"
    }
  ],
  "total": 12,
  "by_status": {
    "pending": 7,
    "submitted": 3,
    "finalized": 2
  }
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
- Mad lib preview: Cache for 1 hour (invalidate on blank changes)

---

## Real-time Updates

Use Server-Sent Events (SSE) for real-time notifications:

```
GET /sse/mad-libs/{mad_lib_id}
```

Events:
- `blank_added`: New blank created
- `blank_removed`: Blank deleted
- `mad_lib_submitted`: Mad lib made available
- `submission_received`: New Libber submission
