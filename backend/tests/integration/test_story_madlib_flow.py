"""Integration tests for story and madlib workflows."""
from uuid import UUID

from src.models import Blank, LearningActivity, LearningSession
from src.models.enums import ActivityType, BlankType, SessionStatus, StoryStatus, StoryType

from .helpers import get_auth_headers


def build_story_payload():
    words = [
        "Once", "upon", "a", "time", "a", "brave", "fox", "met", "a", "kind",
        "owl", "in", "a", "quiet", "forest", "where", "they", "learned",
        "friendship", "and", "courage", "together", "under", "soft", "stars",
        "every", "night", "sharing", "stories", "and", "laughter",
    ]

    story_text = " ".join(words) + ". " + " ".join(words) + "."

    story_elements = {
        "characters": [
            {"name": "Fara", "role": "main", "description": "A curious fox"},
            {"name": "Olio", "role": "supporting", "description": "A wise owl"},
        ],
        "setting": {"time": "evening", "place": "forest", "atmosphere": "cozy"},
        "plot": {
            "beginning": "Fara meets Olio and feels unsure about the forest.",
            "middle": "They explore the forest and learn about courage.",
            "end": "They return home with a lesson about friendship.",
        },
        "moral": "Friendship and courage grow together.",
        "style": "whimsical",
        "themes": ["friendship", "courage"],
    }

    return story_text, story_elements, words


def build_blank_payload(words):
    target_words = ["brave", "fox", "kind"]
    blanks = []

    for word in target_words:
        position = words.index(word)
        context_before = " ".join(words[max(0, position - 2):position])
        context_after = " ".join(words[position + 1:position + 3])

        blanks.append(
            {
                "position_in_story": position,
                "original_word": word,
                "blank_type": BlankType.ADJECTIVE.value if word != "fox" else BlankType.NOUN.value,
                "context_before": context_before,
                "context_after": context_after,
                "hint": f"Replace '{word}' with another word",
                "reference_word": None,
                "reference_position": None,
            }
        )

    return blanks


def test_auth_login_and_me(client, seed_users_group):
    headers = get_auth_headers(
        client,
        seed_users_group["uncle"].email,
        seed_users_group["password"],
    )

    response = client.get("/api/v1/auth/me", headers=headers)

    assert response.status_code == 200
    assert response.json()["email"] == seed_users_group["uncle"].email


def test_story_madlib_flow(client, seed_users_group):
    headers = get_auth_headers(
        client,
        seed_users_group["uncle"].email,
        seed_users_group["password"],
    )

    story_text, story_elements, words = build_story_payload()

    create_response = client.post(
        "/api/v1/stories",
        headers=headers,
        json={
            "groupId": str(seed_users_group["group"].id),
            "title": "The Forest Lesson",
            "storyType": StoryType.FAIRY_TALE.value,
            "storyText": story_text,
            "storyElements": story_elements,
        },
    )

    assert create_response.status_code == 201
    story_id = create_response.json()["id"]

    finalize_response = client.post(
        f"/api/v1/stories/{story_id}/finalize",
        headers=headers,
    )

    assert finalize_response.status_code == 200
    assert finalize_response.json()["status"] == StoryStatus.FINALIZED.value

    madlib_response = client.post(
        "/api/v1/madlibs",
        headers=headers,
        json={
            "story_id": story_id,
            "group_id": str(seed_users_group["group"].id),
        },
    )

    assert madlib_response.status_code == 201
    madlib_id = madlib_response.json()["id"]

    blanks_payload = build_blank_payload(words)

    blanks_response = client.put(
        f"/api/v1/madlibs/{madlib_id}/blanks",
        headers=headers,
        json={"blanks": blanks_payload},
    )

    assert blanks_response.status_code == 200
    assert blanks_response.json()["total_blanks"] == 3

    submit_response = client.post(
        f"/api/v1/madlibs/{madlib_id}/submit",
        headers=headers,
    )

    assert submit_response.status_code == 200
    assert submit_response.json()["status"] == "submitted"

    story_check = client.get(f"/api/v1/stories/{story_id}", headers=headers)

    assert story_check.status_code == 200
    assert story_check.json()["status"] == StoryStatus.MADLIBIZED.value


def test_libber_session_read_endpoints(client, db_session, seed_users_group):
    headers = get_auth_headers(
        client,
        seed_users_group["uncle"].email,
        seed_users_group["password"],
    )

    story_text, story_elements, words = build_story_payload()

    create_response = client.post(
        "/api/v1/stories",
        headers=headers,
        json={
            "groupId": str(seed_users_group["group"].id),
            "title": "The Forest Lesson",
            "storyType": StoryType.FAIRY_TALE.value,
            "storyText": story_text,
            "storyElements": story_elements,
        },
    )
    assert create_response.status_code == 201
    story_id = create_response.json()["id"]

    finalize_response = client.post(
        f"/api/v1/stories/{story_id}/finalize",
        headers=headers,
    )
    assert finalize_response.status_code == 200

    madlib_response = client.post(
        "/api/v1/madlibs",
        headers=headers,
        json={
            "story_id": story_id,
            "group_id": str(seed_users_group["group"].id),
        },
    )
    assert madlib_response.status_code == 201
    madlib_id = madlib_response.json()["id"]

    blanks_payload = build_blank_payload(words)
    blanks_response = client.put(
        f"/api/v1/madlibs/{madlib_id}/blanks",
        headers=headers,
        json={"blanks": blanks_payload},
    )
    assert blanks_response.status_code == 200

    db_session.flush()
    blanks = (
        db_session.query(Blank)
        .filter(Blank.mad_lib_id == UUID(madlib_id))
        .order_by(Blank.position_in_story)
        .all()
    )
    assert len(blanks) == 3

    session = LearningSession(
        mad_lib_id=UUID(madlib_id),
        libber_id=seed_users_group["libber"].id,
        session_number=1,
        blank_ids=[b.id for b in blanks],
        status=SessionStatus.PENDING,
    )
    db_session.add(session)
    db_session.commit()
    db_session.refresh(session)

    activities = []
    for blank in blanks:
        activities.append(
            LearningActivity(
                session_id=session.id,
                blank_id=blank.id,
                activity_type=ActivityType.DEFINITION.value,
                blank_type=blank.blank_type,
                activity_data={
                    "definition": "A describing word",
                    "examples": ["shiny", "brave"],
                },
            )
        )
    db_session.add_all(activities)
    db_session.commit()

    libber_headers = get_auth_headers(
        client,
        seed_users_group["libber"].email,
        seed_users_group["password"],
    )

    next_session = client.get("/api/v1/libbers/sessions/next", headers=libber_headers)
    assert next_session.status_code == 200
    assert next_session.json()["id"] == str(session.id)

    summary_response = client.get(
        f"/api/v1/sessions/{session.id}",
        headers=libber_headers,
    )
    assert summary_response.status_code == 200
    assert summary_response.json()["session_id"] == str(session.id)

    activities_response = client.get(
        f"/api/v1/sessions/{session.id}/activities",
        headers=libber_headers,
    )
    assert activities_response.status_code == 200
    assert activities_response.json()["total"] == 3
