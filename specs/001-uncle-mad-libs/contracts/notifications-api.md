# Notifications API Contract

**Domain**: In-app and delivery notifications
**Version**: v1

## Endpoints

### GET /notifications
List notifications for the current user.

**Authentication**: Required

**Query Parameters**:
- `status`: `unread | read` (optional)
- `page`: default 1
- `per_page`: default 20

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "notification_type": "video_ready",
      "title": "Your video is ready!",
      "body": "Tap to watch your story clip.",
      "related_entity_type": "video",
      "related_entity_id": "uuid",
      "read_status": false,
      "sent_via": ["in_app"],
      "created_at": "2025-12-22T10:00:00Z"
    }
  ],
  "total": 12,
  "unread_count": 3
}
```

---

### POST /notifications/{notification_id}/read
Mark a notification as read.

**Authentication**: Required

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "read_status": true,
  "read_at": "2025-12-22T10:05:00Z"
}
```

---

### POST /notifications/read-all
Mark all notifications as read.

**Authentication**: Required

**Response**: `200 OK`
```json
{
  "marked_count": 12,
  "message": "All notifications marked as read"
}
```

---

### POST /notifications/preferences
Update notification preferences for the current user.

**Authentication**: Required

**Request Body**:
```json
{
  "email_notifications": true,
  "push_notifications": true,
  "in_app_notifications": true
}
```

**Response**: `200 OK`
```json
{
  "email_notifications": true,
  "push_notifications": true,
  "in_app_notifications": true
}
```

