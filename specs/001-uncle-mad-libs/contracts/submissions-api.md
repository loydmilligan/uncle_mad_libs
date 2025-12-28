# Submissions API Contract

**Domain**: Word submissions, review, and selection
**Version**: v1

## Endpoints

### GET /madlibs/{madlib_id}/submissions
Get all submissions for a mad lib, grouped by blank.

**Authentication**: Required (Uncle Mat)

**Response**: `200 OK`
```json
{
  "madlib_id": "uuid",
  "blanks": [
    {
      "blank_id": "uuid",
      "position": 12,
      "blank_type": "adjective",
      "context": "...there was a ___ fox...",
      "reference_word": null,
      "submissions": [
        {
          "id": "uuid",
          "word": "sparkly",
          "libber_id": "uuid",
          "libber_name": "Kiddo",
          "input_method": "text",
          "is_final_selection": false,
          "moderation_status": "approved",
          "videos": [
            { "id": "uuid", "status": "completed", "cdn_url": "https://..." }
          ]
        }
      ],
      "submission_count": 1,
      "has_final_selection": false
    }
  ],
  "total_blanks": 12,
  "total_submissions": 14
}
```

---

### GET /blanks/{blank_id}/submissions
Get submissions for a specific blank.

**Authentication**: Required (Uncle Mat)

**Response**: `200 OK`
```json
{
  "blank": {
    "id": "uuid",
    "position": 12,
    "blank_type": "adjective",
    "context": "..."
  },
  "madlib": { "id": "uuid", "title": "The Fox" },
  "submissions": [
    {
      "id": "uuid",
      "word": "sparkly",
      "libber": { "id": "uuid", "display_name": "Kiddo" },
      "moderation_status": "approved",
      "video": { "id": "uuid", "status": "completed", "cdn_url": "https://..." }
    }
  ],
  "total_submissions": 2,
  "has_final_selection": false
}
```

---

### POST /blanks/{blank_id}/select
Select a submission as the final word.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "submission_id": "uuid"
}
```

**Response**: `200 OK`
```json
{
  "submission_id": "uuid",
  "word": "sparkly",
  "blank_id": "uuid",
  "message": "Selected 'sparkly' as final word"
}
```

---

### DELETE /blanks/{blank_id}/select
Clear the final selection for a blank.

**Authentication**: Required (Uncle Mat)

**Response**: `200 OK`
```json
{
  "blank_id": "uuid",
  "message": "Final selection cleared"
}
```

---

### POST /blanks/{blank_id}/combine
Combine multiple submissions into a new word.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "submission_ids": ["uuid", "uuid"]
}
```

**Response**: `200 OK`
```json
{
  "submission_id": "uuid",
  "combined_word": "sparkle-fuzzy",
  "original_words": ["sparkly", "fuzzy"],
  "blank_id": "uuid",
  "message": "Combined submissions successfully"
}
```

---

### POST /blanks/{blank_id}/custom
Create a custom word (not from submissions).

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{ "word": "glittery" }
```

**Response**: `200 OK`
```json
{
  "submission_id": "uuid",
  "word": "glittery",
  "blank_id": "uuid",
  "video_id": "uuid",
  "message": "Custom word created"
}
```

---

### GET /madlibs/{madlib_id}/statistics
Get statistics for review progress.

**Authentication**: Required (Uncle Mat)

**Response**: `200 OK`
```json
{
  "total_blanks": 12,
  "blanks_with_submissions": 10,
  "blanks_with_selections": 3,
  "total_submissions": 24,
  "unique_libbers": 2,
  "completion_percentage": 25
}
```

