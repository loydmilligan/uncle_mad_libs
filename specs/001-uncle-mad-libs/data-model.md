# Data Model: Uncle Mad Libs
**Feature**: 001-uncle-mad-libs
**Date**: 2025-12-22

## Overview

This document defines the data model for the Uncle Mad Libs application, mapping functional requirements to entities, relationships, and data structures. The model is designed for PostgreSQL with JSONB fields for flexible story metadata.

## Entity Relationship Diagram

```
┌──────────┐         ┌───────────┐         ┌──────────┐
│   User   │◇────────│GroupMember│────────◇│  Group   │
└──────────┘    *  1 └───────────┘ 1  *    └──────────┘
     │                                            │
     │ 1                                          │ 1
     │                                            │
     │ *                                          │ *
┌──────────┐                                 ┌──────────┐
│FeedbackMsg│                                │  Story   │
└──────────┘                                 └──────────┘
     │                                            │
     │ *                                          │ 1
     │                                            │
     │ 1                                          │ *
┌──────────┐                                 ┌──────────┐
│WordSubmis│                                │  MadLib  │
└──────────┘                                 └──────────┘
     │                                            │
     │ *                                          │ 1
     │                                            │
     │ 1                                          │ *
┌──────────┐         ┌──────────┐          ┌──────────┐
│  Video   │         │Learning  │          │  Blank   │
└──────────┘         │ Session  │          └──────────┘
                     └──────────┘
                          │ 1
                          │
                          │ *
                     ┌──────────┐
                     │Learning  │
                     │ Activity │
                     └──────────┘

┌──────────┐         ┌──────────┐
│StoryBook │────────◇│StoryBook │
│          │    1  * │  Asset   │
└──────────┘         └──────────┘
     │
     │ 1
     │
     │ 1
┌──────────┐
│  MadLib  │
└──────────┘
```

## Core Entities

### User

Represents a person using the system with role-based access control.

**Fields**:
- `id`: UUID, primary key
- `email`: String, unique, indexed
- `password_hash`: String (bcrypt)
- `role`: Enum ('uncle_mat', 'libber')
- `display_name`: String
- `avatar_url`: String (optional)
- `age`: Integer (optional, for Libbers - helps content adaptation)
- `created_at`: Timestamp
- `updated_at`: Timestamp
- `last_login`: Timestamp
- `preferences`: JSONB (notification settings, audio preferences, etc.)

**Validation Rules** (from spec):
- FR-001: Must have one of two roles: uncle_mat or libber
- Email must be valid format
- Display name required, 2-50 characters

**Relationships**:
- Many-to-many with Groups (via GroupMember)
- One-to-many with WordSubmissions (as submitter)
- One-to-many with FeedbackMessages (as sender)
- One-to-many with LearningSessions (as participant)

**Indexes**:
- `email` (unique)
- `role`
- `created_at`

---

### Group

A collection of users collaborating on stories.

**Fields**:
- `id`: UUID, primary key
- `name`: String
- `description`: String (optional)
- `created_by`: UUID, foreign key to User
- `created_at`: Timestamp
- `updated_at`: Timestamp
- `settings`: JSONB (notification preferences, session scheduling, etc.)

**Validation Rules**:
- Must have at least one Uncle Mat member
- Name required, 3-100 characters

**Relationships**:
- Many-to-many with Users (via GroupMember)
- One-to-many with Stories
- One-to-many with MadLibs (through Stories)

**Indexes**:
- `created_by`
- `created_at`

---

### GroupMember

Join table for User-Group many-to-many relationship.

**Fields**:
- `id`: UUID, primary key
- `user_id`: UUID, foreign key to User
- `group_id`: UUID, foreign key to Group
- `joined_at`: Timestamp
- `role_in_group`: Enum ('uncle_mat', 'libber') - may differ from user's default role
- `status`: Enum ('active', 'invited', 'inactive')

**Validation Rules** (from spec):
- FR-002: Group must have at least one Uncle Mat
- User can have different role in different groups

**Indexes**:
- `user_id, group_id` (unique composite)
- `group_id, role_in_group`

---

### Story

A narrative with structured elements created by Uncle Mat.

**Fields**:
- `id`: UUID, primary key
- `group_id`: UUID, foreign key to Group
- `created_by`: UUID, foreign key to User (must be Uncle Mat)
- `title`: String
- `story_type`: Enum ('fairy_tale', 'moral_story', 'short_story')
- `story_text`: Text (the complete narrative)
- `story_elements`: JSONB (structured metadata)
  ```json
  {
    "characters": [
      {"name": "...", "role": "main|antagonist|supporting", "description": "..."}
    ],
    "setting": {"time": "...", "place": "...", "atmosphere": "..."},
    "plot": {
      "beginning": "...",
      "middle": "...",
      "end": "..."
    },
    "moral": "...",
    "style": "...",
    "themes": ["..."]
  }
  ```
- `status`: Enum ('draft', 'finalized', 'madlibized', 'completed')
- `created_at`: Timestamp
- `updated_at`: Timestamp
- `finalized_at`: Timestamp (optional)

**Validation Rules** (from spec):
- FR-004: Only Uncle Mats can create stories
- FR-007: Must have structured elements (characters, setting, plot, moral, style)
- FR-010: Must be one of three story types
- Story text required, 100-10000 characters

**Relationships**:
- Many-to-one with Group
- Many-to-one with User (creator, must be Uncle Mat)
- One-to-one with MadLib (optional, after madlibization)

**Indexes**:
- `group_id, status`
- `created_by`
- `story_type`
- `created_at`

---

### MadLib

A story with defined blanks for Libbers to fill.

**Fields**:
- `id`: UUID, primary key
- `story_id`: UUID, foreign key to Story (unique - one mad lib per story)
- `group_id`: UUID, foreign key to Group
- `submitted_by`: UUID, foreign key to User (Uncle Mat who submitted)
- `total_blanks`: Integer
- `blanks_completed`: Integer (count of blanks with final selections)
- `status`: Enum ('draft', 'submitted', 'in_progress', 'completed')
- `submitted_at`: Timestamp (optional)
- `completed_at`: Timestamp (optional)
- `created_at`: Timestamp
- `updated_at`: Timestamp

**Validation Rules** (from spec):
- FR-017: Must be submitted by Uncle Mat to make available to Libbers
- Must have at least 3 blanks (minimum for one session)
- Must reference a finalized Story

**Relationships**:
- One-to-one with Story
- One-to-many with Blanks
- One-to-one with StoryBook (optional, after completion)
- Many-to-one with Group

**Indexes**:
- `story_id` (unique)
- `group_id, status`
- `submitted_at`

---

### Blank

A missing word position in a mad lib requiring specific part of speech or word relationship (relational blank).

**Fields**:
- `id`: UUID, primary key
- `mad_lib_id`: UUID, foreign key to MadLib
- `position_in_story`: Integer (word index in story text)
- `blank_type`: Enum ('noun', 'proper_noun', 'verb', 'adjective', 'adverb', 'interjection', 'interrogative', 'homophone', 'synonym', 'antonym', 'rhyme')
- `context_before`: String (up to 50 chars before blank for display)
- `context_after`: String (up to 50 chars after blank for display)
- `original_word`: String (the word being replaced)
- `hint`: String (optional - e.g., "something you can eat")
- `reference_word`: String (optional - for relational blanks: the word this blank relates to)
- `reference_position`: Integer (optional - position of reference word in story text)
- `final_word_submission_id`: UUID, foreign key to WordSubmission (optional)
- `educational_content`: JSONB (examples, mini-game data for this blank type)
  ```json
  {
    "definition": "...",
    "examples": ["...", "..."],
    "reference_word": "mat",  // for relational blanks
    "mini_game_type": "matching|fill_in|multiple_choice|rhyme_matching",
    "mini_game_data": {...}
  }
  ```
- `status`: Enum ('pending', 'in_session', 'submitted', 'finalized')
- `created_at`: Timestamp

**Blank Type Categories**:

1. **Traditional Parts of Speech** (standalone blanks):
   - `noun`, `proper_noun`, `verb`, `adjective`, `adverb`, `interjection`, `interrogative`
   - Require word matching the part of speech
   - No reference word needed

2. **Relational Blanks** (reference another word in the story):
   - `homophone`: Blank must sound like reference_word (e.g., blank sounds like "knight")
   - `synonym`: Blank must mean same as reference_word (e.g., blank means same as "brave")
   - `antonym`: Blank must be opposite of reference_word (e.g., blank is opposite of "dark")
   - `rhyme`: Blank must rhyme with reference_word (e.g., blank rhymes with "cat")
   - Require reference_word and reference_position to be set

**Validation Rules** (from spec):
- FR-013: Must have labeled blank type
- FR-016: Must show context in story
- Position must be valid word boundary in story text
- Blank type must be one of 11 supported types
- If blank_type is relational (homophone, synonym, antonym, rhyme), reference_word and reference_position MUST be set
- Reference word must exist in story at reference_position

**Relationships**:
- Many-to-one with MadLib
- One-to-many with WordSubmissions
- Many-to-many with LearningSessions (which blanks in which session)

**Indexes**:
- `mad_lib_id, position_in_story`
- `mad_lib_id, status`
- `blank_type`
- `reference_word` (for searching relational blanks)

---

### LearningSession

A set of three blanks presented to a Libber.

**Fields**:
- `id`: UUID, primary key
- `mad_lib_id`: UUID, foreign key to MadLib
- `libber_id`: UUID, foreign key to User (must be Libber role)
- `session_number`: Integer (1st session, 2nd session, etc. for this Libber)
- `blank_ids`: Array of UUID (exactly 3 blanks)
- `status`: Enum ('pending', 'in_progress', 'completed', 'abandoned')
- `started_at`: Timestamp (optional)
- `completed_at`: Timestamp (optional)
- `feedback_shown`: Boolean (whether positive feedback was delivered)
- `performance_score`: Integer (0-100, based on learning activities)

**Validation Rules** (from spec):
- FR-022: Must contain exactly 3 blanks
- FR-005: Only Libbers can participate in sessions
- All blanks must belong to the same MadLib
- Libber must be member of the Group owning the MadLib

**Relationships**:
- Many-to-one with MadLib
- Many-to-one with User (the Libber)
- One-to-many with LearningActivities
- One-to-many with WordSubmissions (3 expected)

**Indexes**:
- `mad_lib_id, libber_id`
- `libber_id, status`
- `started_at`

---

### LearningActivity

Educational content or mini-game associated with a blank type (part of speech or word relationship).

**Fields**:
- `id`: UUID, primary key
- `session_id`: UUID, foreign key to LearningSession
- `blank_id`: UUID, foreign key to Blank
- `activity_type`: Enum ('definition', 'examples', 'mini_game', 'word_usage', 'relational_challenge')
- `blank_type`: Enum (same as Blank.blank_type - one of 11 types)
- `activity_data`: JSONB (activity-specific data, includes reference_word for relational blanks)
- `started_at`: Timestamp
- `completed_at`: Timestamp (optional)
- `completion_status`: Enum ('pending', 'in_progress', 'completed', 'skipped')
- `performance_data`: JSONB (scores, attempts, time taken)
  ```json
  {
    "attempts": 2,
    "correct_answers": 4,
    "total_questions": 5,
    "time_seconds": 45,
    "skipped": false
  }
  ```

**Validation Rules** (from spec):
- FR-023: Must provide educational content for blank type (traditional POS or relational)
- FR-024: Must support mini-games
- FR-025: Must provide usage examples
- FR-026: Must track progress and performance
- For relational blank types, activity_data must include reference word and relationship explanation

**Relationships**:
- Many-to-one with LearningSession
- Many-to-one with Blank

**Indexes**:
- `session_id, blank_id`
- `activity_type`
- `completed_at`

---

### WordSubmission

A Libber's word for a specific blank.

**Fields**:
- `id`: UUID, primary key
- `blank_id`: UUID, foreign key to Blank
- `session_id`: UUID, foreign key to LearningSession
- `libber_id`: UUID, foreign key to User
- `word`: String (the submitted word)
- `input_method`: Enum ('voice', 'text')
- `transcription_confidence`: Float (0-1, for voice input)
- `moderation_status`: Enum ('pending', 'approved', 'flagged', 'rejected')
- `moderation_flags`: Array of String (specific issues if flagged)
- `video_id`: UUID, foreign key to Video (optional, after video generation)
- `is_final_selection`: Boolean (chosen by Uncle Mat for story)
- `submitted_at`: Timestamp
- `reviewed_at`: Timestamp (optional, when Uncle Mat reviews)

**Validation Rules** (from spec):
- FR-028: Must support voice input
- FR-029: Must support text input
- FR-054: Must be validated for appropriateness
- Word must match part of speech (validation TBD)
- Word length 1-50 characters

**Relationships**:
- Many-to-one with Blank
- Many-to-one with LearningSession
- Many-to-one with User (Libber)
- One-to-one with Video (optional)
- One-to-many with FeedbackMessages

**Indexes**:
- `blank_id, libber_id`
- `session_id`
- `moderation_status`
- `is_final_selection`
- `submitted_at`

---

### Video

An AI-generated cartoon clip showing story segment with word choices.

**Fields**:
- `id`: UUID, primary key
- `word_submission_id`: UUID, foreign key to WordSubmission (unique)
- `mad_lib_id`: UUID, foreign key to MadLib
- `libber_id`: UUID, foreign key to User
- `s3_key`: String (object storage path)
- `cdn_url`: String (CloudFront URL for streaming)
- `duration_seconds`: Integer
- `file_size_bytes`: Integer
- `generation_status`: Enum ('pending', 'processing', 'completed', 'failed')
- `generation_metadata`: JSONB
  ```json
  {
    "service": "runway|pika",
    "model_version": "...",
    "prompt": "...",
    "style_params": {...},
    "error_message": "..." // if failed
  }
  ```
- `created_at`: Timestamp
- `generated_at`: Timestamp (optional, when completed)
- `notified_at`: Timestamp (optional, when Libber notified)

**Validation Rules** (from spec):
- FR-036: Must be AI-generated cartoon
- FR-037: One video per Libber per session
- FR-038: Must be available for viewing after generation
- FR-004: Must complete within 5 minutes (SC-004)

**Relationships**:
- One-to-one with WordSubmission
- Many-to-one with MadLib
- Many-to-one with User (Libber)

**Indexes**:
- `word_submission_id` (unique)
- `mad_lib_id, libber_id`
- `generation_status`
- `created_at`

---

### FeedbackMessage

Communication from Uncle Mat to Libber about word submission.

**Fields**:
- `id`: UUID, primary key
- `word_submission_id`: UUID, foreign key to WordSubmission
- `uncle_mat_id`: UUID, foreign key to User (must be Uncle Mat)
- `libber_id`: UUID, foreign key to User (must be Libber)
- `message_text`: Text
- `encouragement_type`: Enum ('praise', 'suggestion', 'question', 'general')
- `read_status`: Boolean
- `sent_at`: Timestamp
- `read_at`: Timestamp (optional)

**Validation Rules** (from spec):
- FR-044: Must be from Uncle Mat to Libber
- FR-045: Must be delivered to correct Libber
- Message length 10-1000 characters

**Relationships**:
- Many-to-one with WordSubmission
- Many-to-one with User (Uncle Mat sender)
- Many-to-one with User (Libber recipient)

**Indexes**:
- `word_submission_id`
- `libber_id, read_status`
- `sent_at`

---

### StoryBook

The final assembled product combining videos, images, and narration.

**Fields**:
- `id`: UUID, primary key
- `mad_lib_id`: UUID, foreign key to MadLib (unique)
- `group_id`: UUID, foreign key to Group
- `assembled_by`: UUID, foreign key to User (Uncle Mat)
- `title`: String
- `duration_seconds`: Integer (total playback time)
- `narration_audio_s3_key`: String (optional, if Uncle Mat recorded)
- `narration_audio_cdn_url`: String (optional)
- `narration_type`: Enum ('recorded', 'tts', 'none')
- `tts_config`: JSONB (if TTS used)
  ```json
  {
    "service": "elevenlabs|azure|google",
    "voice_id": "...",
    "settings": {...}
  }
  ```
- `timeline`: JSONB (sequence of assets with timing)
  ```json
  {
    "segments": [
      {
        "type": "video|image",
        "asset_id": "uuid",
        "start_time": 0,
        "duration": 15,
        "transition": "fade|cut|none"
      }
    ]
  }
  ```
- `status`: Enum ('draft', 'assembling', 'completed', 'published')
- `created_at`: Timestamp
- `published_at`: Timestamp (optional)

**Validation Rules** (from spec):
- FR-046: Must arrange video clips in story order
- FR-048: Must support voice recording
- FR-049: Must support TTS generation
- FR-050: Must synchronize audio with visuals
- FR-051: Must produce final digital book

**Relationships**:
- One-to-one with MadLib
- Many-to-one with Group
- Many-to-one with User (assembler, Uncle Mat)
- One-to-many with StoryBookAssets

**Indexes**:
- `mad_lib_id` (unique)
- `group_id, status`
- `published_at`

---

### StoryBookAsset

Individual media assets (videos, images) used in story book.

**Fields**:
- `id`: UUID, primary key
- `story_book_id`: UUID, foreign key to StoryBook
- `asset_type`: Enum ('video', 'image', 'transition_image')
- `source_video_id`: UUID, foreign key to Video (optional, if type is video)
- `s3_key`: String (if generated image/transition)
- `cdn_url`: String
- `position_in_timeline`: Integer (sort order)
- `duration_seconds`: Integer (for videos)
- `metadata`: JSONB
  ```json
  {
    "prompt": "...",  // for AI-generated images
    "style": "...",
    "libber_name": "..."  // if from libber's video
  }
  ```
- `created_at`: Timestamp

**Validation Rules** (from spec):
- FR-047: Images must be AI-generated for transitions
- Must reference either source_video_id OR have s3_key for generated image
- Position must be unique within story book timeline

**Relationships**:
- Many-to-one with StoryBook
- Many-to-one with Video (optional, if reusing existing video)

**Indexes**:
- `story_book_id, position_in_timeline`
- `asset_type`

---

### Notification

A message to a user about events.

**Fields**:
- `id`: UUID, primary key
- `user_id`: UUID, foreign key to User
- `notification_type`: Enum ('new_blanks', 'video_ready', 'story_complete', 'feedback_received', 'session_reminder')
- `title`: String
- `body`: String
- `related_entity_type`: Enum ('mad_lib', 'video', 'story_book', 'feedback_message', 'learning_session')
- `related_entity_id`: UUID
- `read_status`: Boolean
- `sent_via`: Array of Enum ('push', 'in_app', 'email')
- `created_at`: Timestamp
- `sent_at`: Timestamp (optional)
- `read_at`: Timestamp (optional)
- `push_notification_id`: String (optional, external service ID)

**Validation Rules** (from spec):
- FR-018: Notify Libbers when blanks available
- FR-019: Notify Libbers when video ready
- FR-020: Notify Libbers when story book complete
- FR-021: Support both in-app and push notifications

**Relationships**:
- Many-to-one with User
- Polymorphic relationship to various entities via related_entity_type/id

**Indexes**:
- `user_id, read_status`
- `notification_type`
- `created_at`

---

## Indexes Summary

**High-Traffic Query Patterns**:

1. **User lookup by email** (login): `users.email`
2. **Group membership lookup**: `group_members(user_id, group_id)`
3. **Stories by group and status**: `stories(group_id, status)`
4. **Active mad libs for group**: `mad_libs(group_id, status)`
5. **Blanks for mad lib**: `blanks(mad_lib_id, status)`
6. **Sessions for Libber**: `learning_sessions(libber_id, status)`
7. **Unread notifications**: `notifications(user_id, read_status)`
8. **Pending video generation**: `videos(generation_status)`
9. **Word submissions for blank**: `word_submissions(blank_id, moderation_status)`

**Composite Indexes**:
- `group_members(user_id, group_id)` - unique constraint + fast membership check
- `stories(group_id, status)` - list stories by status within group
- `mad_libs(group_id, status)` - find active mad libs
- `blanks(mad_lib_id, status)` - find blanks needing attention
- `word_submissions(blank_id, libber_id)` - check if Libber already submitted

---

## Migration Strategy

**Phase 1 (MVP Core)**:
1. User, Group, GroupMember
2. Story, MadLib, Blank
3. LearningSession, WordSubmission

**Phase 2 (Learning & Content)**:
4. LearningActivity
5. Video
6. Notification

**Phase 3 (Collaboration & Final)**:
7. FeedbackMessage
8. StoryBook, StoryBookAsset

**Each migration should**:
- Include appropriate indexes
- Add foreign key constraints
- Include timestamp triggers for updated_at
- Include enum types and constraints
- Validate data integrity

---

## Data Validation & Constraints

**Database-Level Constraints**:
- Foreign keys with CASCADE on delete where appropriate
- Enum types for all status fields
- NOT NULL constraints on required fields
- UNIQUE constraints on one-to-one relationships
- CHECK constraints for array lengths (e.g., session blanks = 3)
- CHECK constraints for valid email format
- CHECK constraints for role-based permissions (e.g., only Uncle Mats create stories)

**Application-Level Validation** (Pydantic models):
- String length limits
- Part of speech matching for word submissions
- Age range for Libbers (5-10)
- Session size (exactly 3 blanks)
- Content moderation before display
- Permission checks (Uncle Mat vs Libber actions)

---

## JSONB Schema Examples

**Story Elements** (story.story_elements):
```json
{
  "characters": [
    {
      "name": "Luna the Brave",
      "role": "main",
      "description": "A curious young fox who loves adventures"
    },
    {
      "name": "Grumpy Gus",
      "role": "antagonist",
      "description": "An old owl who guards the magical forest"
    }
  ],
  "setting": {
    "time": "twilight",
    "place": "enchanted forest",
    "atmosphere": "mysterious and magical"
  },
  "plot": {
    "beginning": "Luna discovers a hidden path in the forest...",
    "middle": "She must solve three riddles to pass Grumpy Gus...",
    "end": "By being kind and clever, Luna earns Gus's friendship"
  },
  "moral": "Kindness and cleverness can turn enemies into friends",
  "style": "whimsical, gentle",
  "themes": ["friendship", "courage", "wisdom"]
}
```

**Blank Educational Content** (blank.educational_content):
```json
{
  "definition": "An adjective describes how something looks, feels, sounds, tastes, or acts",
  "examples": [
    "The __fuzzy__ kitten purred softly",
    "She wore a __sparkly__ dress to the party"
  ],
  "mini_game_type": "matching",
  "mini_game_data": {
    "pairs": [
      {"word": "happy", "image": "smiling_face.png"},
      {"word": "sad", "image": "crying_face.png"},
      {"word": "excited", "image": "jumping_person.png"}
    ]
  }
}
```

**Learning Activity Performance** (learning_activity.performance_data):
```json
{
  "attempts": 1,
  "correct_answers": 4,
  "total_questions": 5,
  "time_seconds": 67,
  "skipped": false,
  "hints_used": 1,
  "accuracy_percent": 80
}
```

**StoryBook Timeline** (story_book.timeline):
```json
{
  "segments": [
    {
      "type": "image",
      "asset_id": "uuid-123",
      "start_time": 0,
      "duration": 5,
      "transition": "fade"
    },
    {
      "type": "video",
      "asset_id": "uuid-456",
      "start_time": 5,
      "duration": 15,
      "transition": "cut"
    },
    {
      "type": "image",
      "asset_id": "uuid-789",
      "start_time": 20,
      "duration": 3,
      "transition": "fade"
    }
  ],
  "total_duration": 23
}
```

---

## Query Optimization Notes

**Common Queries**:

1. **Get active mad libs for Libber's groups**:
```sql
SELECT ml.* FROM mad_libs ml
JOIN group_members gm ON ml.group_id = gm.group_id
WHERE gm.user_id = :libber_id
  AND gm.role_in_group = 'libber'
  AND ml.status = 'submitted'
ORDER BY ml.submitted_at DESC;
```

2. **Get next session blanks for Libber**:
```sql
SELECT b.* FROM blanks b
JOIN mad_libs ml ON b.mad_lib_id = ml.id
JOIN group_members gm ON ml.group_id = gm.group_id
WHERE gm.user_id = :libber_id
  AND b.status = 'pending'
  AND b.id NOT IN (
    SELECT blank_id FROM word_submissions WHERE libber_id = :libber_id
  )
LIMIT 3;
```

3. **Get Uncle Mat's pending review items**:
```sql
SELECT ws.*, b.part_of_speech, u.display_name as libber_name
FROM word_submissions ws
JOIN blanks b ON ws.blank_id = b.id
JOIN mad_libs ml ON b.mad_lib_id = ml.id
JOIN users u ON ws.libber_id = u.id
WHERE ml.group_id IN (
  SELECT group_id FROM group_members
  WHERE user_id = :uncle_mat_id AND role_in_group = 'uncle_mat'
)
  AND ws.moderation_status = 'approved'
  AND ws.reviewed_at IS NULL
ORDER BY ws.submitted_at ASC;
```

---

## Data Retention & Privacy

**Retention Policies**:
- User data: Retained until account deletion
- Stories & MadLibs: Retained indefinitely unless user requests deletion
- Videos & Images: Retained for 1 year after story book publication, then archived to cold storage
- Learning activity data: Retained for 2 years for progress tracking
- Notifications: Purged after 90 days if read, 1 year if unread

**Privacy Considerations**:
- Child data (Libbers) must comply with COPPA
- Video/audio recordings require parental consent
- Personal data encrypted at rest
- Access logs for all child data queries
- Regular audit trail for moderation decisions

---

## Future Extensions

**Potential Schema Additions**:
- `Achievements` - gamification for Libbers (badges, points)
- `StoryTemplates` - pre-built story structures for Uncle Mats
- `VocabularyProgress` - track Libber's parts of speech mastery
- `GroupInvitations` - formal invitation workflow
- `ContentReports` - user-reported inappropriate content
- `StoryCollections` - group multiple story books into series
- `CharacterLibrary` - reusable characters across stories
