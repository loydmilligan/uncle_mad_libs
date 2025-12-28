"""Integration test fixtures."""
import os
import sys
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.exc import SQLAlchemyError

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.append(str(PROJECT_ROOT))

from src.database import SessionLocal, engine
from src.main import app
from src.models import Group, GroupMember, User
from src.models.enums import GroupMemberStatus, UserRole
from src.utils.password import hash_password


@pytest.fixture(scope="session", autouse=True)
def _require_integration_tests():
    """Skip integration tests unless explicitly enabled."""
    if os.getenv("INTEGRATION_TESTS") != "1":
        pytest.skip("Set INTEGRATION_TESTS=1 to run integration tests.")


@pytest.fixture(scope="session")
def client() -> TestClient:
    """Provide a TestClient for integration tests."""
    with TestClient(app) as test_client:
        yield test_client


@pytest.fixture
def db_session():
    """Provide a database session for integration tests."""
    try:
        connection = engine.connect()
        connection.close()
    except SQLAlchemyError as exc:
        pytest.skip(f"Database not reachable: {exc}")

    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()


@pytest.fixture
def seed_users_group(db_session):
    """Create an Uncle Mat + Libber and a shared group."""
    suffix = uuid4().hex[:8]
    password = "password123!"

    uncle = User(
        email=f"uncle_{suffix}@example.com",
        password_hash=hash_password(password),
        role=UserRole.UNCLE_MAT.value,
        display_name="Uncle Test",
    )
    libber = User(
        email=f"libber_{suffix}@example.com",
        password_hash=hash_password(password),
        role=UserRole.LIBBER.value,
        display_name="Libber Test",
        age=8,
    )

    db_session.add_all([uncle, libber])
    db_session.commit()
    db_session.refresh(uncle)
    db_session.refresh(libber)

    group = Group(
        name=f"Test Group {suffix}",
        description="Integration test group",
        created_by=uncle.id,
        settings={},
    )
    db_session.add(group)
    db_session.commit()
    db_session.refresh(group)

    members = [
        GroupMember(
            user_id=uncle.id,
            group_id=group.id,
            role_in_group=UserRole.UNCLE_MAT.value,
            status=GroupMemberStatus.ACTIVE.value,
        ),
        GroupMember(
            user_id=libber.id,
            group_id=group.id,
            role_in_group=UserRole.LIBBER.value,
            status=GroupMemberStatus.ACTIVE.value,
        ),
    ]
    db_session.add_all(members)
    db_session.commit()

    yield {
        "uncle": uncle,
        "libber": libber,
        "group": group,
        "password": password,
    }
