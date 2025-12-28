# Auth API Contract

**Domain**: Authentication and user identity
**Version**: v1

## Endpoints

### POST /auth/register
Create a new user account.

**Request Body**:
```json
{
  "email": "kiddo@example.com",
  "password": "string (min 8)",
  "display_name": "string (2-100)",
  "role": "uncle_mat | libber",
  "age": 8
}
```

**Response**: `201 Created`
```json
{
  "access_token": "jwt",
  "token_type": "bearer",
  "user_id": "uuid",
  "role": "libber"
}
```

**Errors**:
- `400` - Email already exists
- `422` - Validation errors

---

### POST /auth/login
Authenticate user with email and password.

**Request Body**:
```json
{
  "email": "kiddo@example.com",
  "password": "string"
}
```

**Response**: `200 OK`
```json
{
  "access_token": "jwt",
  "token_type": "bearer",
  "user_id": "uuid",
  "role": "libber"
}
```

**Errors**:
- `401` - Invalid credentials

---

### POST /auth/refresh
Refresh a JWT token.

**Request Body**:
```json
{
  "token": "expired_or_soon_expiring_jwt"
}
```

**Response**: `200 OK`
```json
{
  "access_token": "jwt",
  "token_type": "bearer",
  "user_id": "uuid",
  "role": "uncle_mat"
}
```

**Errors**:
- `401` - Invalid or expired token

---

### GET /auth/me
Return the current authenticated user.

**Authentication**: Required

**Response**: `200 OK`
```json
{
  "id": "uuid",
  "email": "kiddo@example.com",
  "display_name": "Kiddo",
  "role": "libber",
  "avatar_url": null,
  "age": 8
}
```

**Errors**:
- `401` - Unauthorized

