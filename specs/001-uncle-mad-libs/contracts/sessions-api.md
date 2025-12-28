# Sessions API Contract

**Domain**: Learning sessions and activities (Libbers)
**Version**: v1

## Endpoints

### GET /libbers/sessions/next
Get the next pending session for the current Libber.

**Authentication**: Required (Libber)

**Query Parameters**:
- `mad_lib_id` (optional)

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "mad_lib_id": "uuid",
  "libber_id": "uuid",
  "session_number": 1,
  "blank_ids": ["uuid", "uuid", "uuid"],
  "status": "pending",
  "started_at": null,
  "completed_at": null
}
```

**Response**: `200 OK` (no sessions)
```json
null
```

---

### GET /sessions/{session_id}
Get session summary with progress.

**Authentication**: Required (Libber owner or Uncle Mat)

**Response**: `200 OK`
```json
{
  "session_id": "uuid",
  "status": "in_progress",
  "session_number": 1,
  "activities": { "total": 3, "completed": 1, "progress_pct": 33 },
  "submissions": { "needed": 3, "submitted": 1, "approved": 1, "progress_pct": 33 },
  "ready_for_completion": false,
  "completion_reason": "pending activities",
  "performance_score": null,
  "feedback_shown": false
}
```

---

### GET /sessions/{session_id}/activities
List learning activities for a session.

**Authentication**: Required (Libber owner or Uncle Mat)

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "activity_type": "matching",
      "blank_type": "adjective",
      "completion_status": "pending",
      "started_at": null,
      "completed_at": null
    }
  ],
  "total": 3
}
```

---

### POST /sessions/{session_id}/submit
Submit a word via text input.

**Authentication**: Required (Libber)

**Request Body**:
```json
{
  "blank_id": "uuid",
  "word": "sparkly"
}
```

**Response**: `200 OK`
```json
{
  "submission": {
    "id": "uuid",
    "blank_id": "uuid",
    "session_id": "uuid",
    "libber_id": "uuid",
    "word": "sparkly",
    "input_method": "text",
    "moderation_status": "pending",
    "submitted_at": "2025-12-22T10:00:00Z"
  },
  "message": "Word submitted successfully"
}
```

---

### POST /sessions/{session_id}/submit/voice
Submit a word via voice input.

**Authentication**: Required (Libber)

**Form Data**:
- `blank_id`: UUID
- `audio`: file (wav/mp3)

**Response**: `200 OK`
```json
{
  "submission": {
    "id": "uuid",
    "blank_id": "uuid",
    "session_id": "uuid",
    "libber_id": "uuid",
    "word": "sparkly",
    "input_method": "voice",
    "moderation_status": "pending",
    "transcription_confidence": 0.92,
    "submitted_at": "2025-12-22T10:00:00Z"
  },
  "transcription": "sparkly",
  "confidence": 0.92,
  "message": "Voice submission transcribed and submitted successfully"
}
```

---

### POST /sessions/{session_id}/complete
Mark a session complete and return feedback.

**Authentication**: Required (Libber)

**Request Body**:
```json
{
  "force": false
}
```

**Response**: `200 OK`
```json
{
  "session": {
    "id": "uuid",
    "status": "completed",
    "performance_score": 84
  },
  "performance_score": 84,
  "feedback_message": "Great job! You're learning well!"
}
```

---

### GET /libbers/{libber_id}/activities
Return activity history for analytics.

**Authentication**: Required (Libber owner or Uncle Mat)

**Query Parameters**:
- `limit` (default 50)

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "session_id": "uuid",
      "activity_type": "matching",
      "blank_type": "adjective",
      "completion_status": "completed",
      "performance_data": { "correct_answers": 4, "total_questions": 5 },
      "started_at": "2025-12-22T10:00:00Z",
      "completed_at": "2025-12-22T10:02:00Z"
    }
  ],
  "total": 12
}
```

---

### GET /sessions/{session_id}/performance
Return performance metrics for a session.

**Authentication**: Required (Libber owner or Uncle Mat)

**Response**: `200 OK`
```json
{
  "session_id": "uuid",
  "performance_score": 84,
  "activities": { "total": 3, "completed": 3, "completion_rate": 100 },
  "quiz_performance": { "total_questions": 10, "correct_answers": 8, "accuracy": 80 },
  "submissions": { "total": 3, "approved": 3, "approval_rate": 100 },
  "time": { "total_seconds": 120, "average_per_activity": 40 }
}
```

