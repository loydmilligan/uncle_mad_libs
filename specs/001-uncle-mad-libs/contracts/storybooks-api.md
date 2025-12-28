# Storybooks API Contract

**Domain**: Storybook assembly and publishing
**Version**: v1

## Endpoints

### POST /storybooks/madlibs/{madlib_id}/storybook
Create a new storybook from a completed mad lib.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "title": "The Sparkly Fox",
  "description": "A story about courage"
}
```

**Response**: `201 Created`
```json
{
  "id": "uuid",
  "madlib_id": "uuid",
  "uncle_mat_id": "uuid",
  "title": "The Sparkly Fox",
  "status": "draft",
  "narration_type": "none",
  "timeline": { "segments": [], "total_duration": 0 }
}
```

---

### GET /storybooks/{storybook_id}
Get storybook details.

**Authentication**: Required (Uncle Mat or Libber in group)

**Query Parameters**:
- `include_assets` (boolean)

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "madlib_id": "uuid",
  "title": "The Sparkly Fox",
  "status": "assembled",
  "narration_url": "https://...",
  "timeline": { "segments": [], "total_duration": 45 },
  "assets": [
    { "id": "uuid", "asset_type": "video", "asset_url": "https://..." }
  ]
}
```

---

### PUT /storybooks/{storybook_id}/timeline
Update the storybook timeline.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "timeline": {
    "segments": [
      {
        "asset_id": "uuid",
        "start_time": 0,
        "duration": 10,
        "asset_type": "video",
        "transition": "cut"
      }
    ],
    "total_duration": 10
  }
}
```

**Response**: `200 OK` (updated storybook)

---

### POST /storybooks/{storybook_id}/images
Generate a transition image.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "prompt": "A cozy forest clearing at sunset",
  "position": 2,
  "style": "storybook watercolor"
}
```

**Response**: `200 OK`
```json
{
  "asset_id": "uuid",
  "asset_url": "https://...",
  "thumbnail_url": "https://...",
  "position": 2
}
```

---

### POST /storybooks/{storybook_id}/narration
Upload or generate narration.

**Authentication**: Required (Uncle Mat)

**Request Body (upload metadata)**:
```json
{
  "narration_type": "upload",
  "duration": 45
}
```

**Request Body (TTS)**:
```json
{
  "text": "Once upon a time...",
  "tts_config": { "service": "elevenlabs", "voice_id": "voice_1" }
}
```

**Response**: `200 OK`
```json
{
  "narration_url": "https://...",
  "narration_duration": 45,
  "narration_type": "tts"
}
```

---

### POST /storybooks/{storybook_id}/publish
Publish the storybook.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{ "confirm": true }
```

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "status": "published",
  "published_url": "https://...",
  "published_at": "2025-12-22T10:00:00Z"
}
```

---

### GET /storybooks/libbers/storybooks
List published storybooks for the current Libber.

**Authentication**: Required (Libber)

**Response**: `200 OK`
```json
[
  {
    "id": "uuid",
    "madlib_id": "uuid",
    "title": "The Sparkly Fox",
    "status": "published",
    "published_at": "2025-12-22T10:00:00Z"
  }
]
```

---

### GET /storybooks/{storybook_id}/contributions/{libber_id}
Get contribution highlights for a Libber.

**Authentication**: Required (Libber owner or Uncle Mat)

**Response**: `200 OK`
```json
{
  "storybook_id": "uuid",
  "libber_id": "uuid",
  "contributions": [
    { "blank_id": "uuid", "word": "sparkly", "timestamp": 12.5 }
  ]
}
```

