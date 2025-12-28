# Groups API Contract

**Domain**: Groups and memberships
**Version**: v1

## Endpoints

### POST /groups
Create a new group.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "name": "Storytime Crew",
  "description": "Family group",
  "settings": {
    "isPrivate": true,
    "notifyOnNewStory": true
  }
}
```

**Response**: `201 Created`
```json
{
  "id": "uuid",
  "name": "Storytime Crew",
  "description": "Family group",
  "created_by": "uuid",
  "settings": {},
  "created_at": "2025-12-22T10:00:00Z",
  "updated_at": "2025-12-22T10:00:00Z"
}
```

---

### GET /groups
List groups the user belongs to.

**Authentication**: Required

**Query Parameters**:
- `page` (default 1)
- `per_page` (default 20)

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "Storytime Crew",
      "description": "Family group",
      "member_count": 3,
      "uncle_mats_count": 1,
      "libbers_count": 2,
      "created_at": "2025-12-22T10:00:00Z"
    }
  ],
  "total": 1
}
```

---

### GET /groups/{group_id}
Get group details.

**Authentication**: Required (Group member)

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "name": "Storytime Crew",
  "description": "Family group",
  "settings": {},
  "members": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "role_in_group": "uncle_mat",
      "status": "active",
      "joined_at": "2025-12-22T10:00:00Z"
    }
  ]
}
```

---

### PATCH /groups/{group_id}
Update group details.

**Authentication**: Required (Uncle Mat in group)

**Request Body**:
```json
{
  "name": "New Name",
  "description": "Updated description",
  "settings": { "notifyOnNewStory": false }
}
```

**Response**: `200 OK` (updated group object)

---

### DELETE /groups/{group_id}
Delete a group.

**Authentication**: Required (Group owner)

**Response**: `204 No Content`

---

### GET /groups/{group_id}/members
List group members.

**Authentication**: Required (Group member)

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "user_id": "uuid",
      "role_in_group": "libber",
      "status": "active",
      "joined_at": "2025-12-22T10:00:00Z"
    }
  ],
  "total": 3
}
```

---

### POST /groups/{group_id}/members
Add a member by user_id.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "user_id": "uuid",
  "role_in_group": "libber"
}
```

**Response**: `201 Created` (member object)

---

### POST /groups/{group_id}/invite
Invite a user by email.

**Authentication**: Required (Uncle Mat)

**Request Body**:
```json
{
  "email": "kiddo@example.com",
  "role": "libber",
  "message": "Join our story group"
}
```

**Response**: `201 Created`
```json
{
  "invitation_id": "uuid",
  "group_id": "uuid",
  "email": "kiddo@example.com",
  "role": "libber",
  "status": "pending"
}
```

---

### GET /invitations
List pending invitations for the current user.

**Authentication**: Required

**Response**: `200 OK`
```json
{
  "items": [
    {
      "id": "uuid",
      "group_id": "uuid",
      "group_name": "Storytime Crew",
      "role": "libber",
      "status": "pending",
      "created_at": "2025-12-22T10:00:00Z"
    }
  ],
  "total": 1
}
```

---

### POST /invitations/{invitation_id}/accept
Accept a group invitation.

**Authentication**: Required

**Response**: `200 OK`
```json
{
  "member_id": "uuid",
  "group_id": "uuid",
  "status": "active"
}
```

---

### POST /invitations/{invitation_id}/reject
Reject a group invitation.

**Authentication**: Required

**Response**: `200 OK`
```json
{
  "invitation_id": "uuid",
  "status": "rejected"
}
```

---

### GET /groups/{group_id}/stats
Group statistics for dashboards.

**Authentication**: Required (Group member)

**Response**: `200 OK`
```json
{
  "total_stories": 12,
  "total_madlibs": 9,
  "total_sessions": 42,
  "active_members": 3,
  "stories_this_week": 2,
  "sessions_this_week": 6
}
```

