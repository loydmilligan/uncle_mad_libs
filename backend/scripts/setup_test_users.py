"""Setup test users for Uncle Mad Libs."""
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

import asyncio
from datetime import datetime
from uuid import uuid4

from sqlalchemy.orm import Session

from src.database import SessionLocal
from src.models.user import User
from src.models.group import Group
from src.models.group_member import GroupMember
from src.models.enums import UserRole, GroupMemberStatus
from src.utils.password import hash_password


async def setup_test_users():
    """Create test Uncle Mat and Libber users."""
    db = SessionLocal()

    try:
        # Check if users already exist
        uncle_mat = db.query(User).filter(User.email == "matt@email.com").first()
        libber = db.query(User).filter(User.email == "mara@email.com").first()

        # Create Uncle Mat if doesn't exist
        if not uncle_mat:
            print("Creating Uncle Mat user: matt@email.com")
            uncle_mat = User(
                id=uuid4(),
                email="matt@email.com",
                password_hash=hash_password("Password123"),
                display_name="Uncle Matt",
                role="uncle_mat",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(uncle_mat)
            db.flush()
            print(f"✓ Created Uncle Mat with ID: {uncle_mat.id}")
        else:
            print(f"✓ Uncle Mat already exists with ID: {uncle_mat.id}")

        # Create Libber if doesn't exist
        if not libber:
            print("Creating Libber user: mara@email.com")
            libber = User(
                id=uuid4(),
                email="mara@email.com",
                password_hash=hash_password("Password123"),
                display_name="Mara",
                role="libber",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(libber)
            db.flush()
            print(f"✓ Created Libber with ID: {libber.id}")
        else:
            print(f"✓ Libber already exists with ID: {libber.id}")

        # Check if group exists for Uncle Mat
        group = db.query(Group).filter(Group.created_by == uncle_mat.id).first()

        if not group:
            print("Creating test group...")
            group = Group(
                id=uuid4(),
                name="Matt's Family",
                description="Test group for Uncle Matt and Mara",
                created_by=uncle_mat.id,
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(group)
            db.flush()
            print(f"✓ Created group with ID: {group.id}")
        else:
            print(f"✓ Group already exists with ID: {group.id}")

        # Add Uncle Mat to group if not already a member
        uncle_mat_membership = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group.id,
                GroupMember.user_id == uncle_mat.id,
            )
            .first()
        )

        if not uncle_mat_membership:
            print("Adding Uncle Mat to group...")
            uncle_mat_membership = GroupMember(
                id=uuid4(),
                group_id=group.id,
                user_id=uncle_mat.id,
                role_in_group="uncle_mat",
                status="active",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(uncle_mat_membership)
            print("✓ Uncle Mat added to group")
        else:
            print("✓ Uncle Mat already in group")

        # Add Libber to group if not already a member
        libber_membership = (
            db.query(GroupMember)
            .filter(
                GroupMember.group_id == group.id,
                GroupMember.user_id == libber.id,
            )
            .first()
        )

        if not libber_membership:
            print("Adding Libber to group...")
            libber_membership = GroupMember(
                id=uuid4(),
                group_id=group.id,
                user_id=libber.id,
                role_in_group="libber",
                status="active",
                created_at=datetime.utcnow(),
                updated_at=datetime.utcnow(),
            )
            db.add(libber_membership)
            print("✓ Libber added to group")
        else:
            print("✓ Libber already in group")

        db.commit()

        print("\n" + "=" * 60)
        print("✅ TEST USERS SETUP COMPLETE!")
        print("=" * 60)
        print("\nUncle Mat Login:")
        print("  Email: matt@email.com")
        print("  Password: Password123")
        print(f"  User ID: {uncle_mat.id}")
        print("\nLibber Login:")
        print("  Email: mara@email.com")
        print("  Password: Password123")
        print(f"  User ID: {libber.id}")
        print(f"\nGroup ID: {group.id}")
        print(f"Group Name: {group.name}")
        print("\nYou can now login with either account at:")
        print("  http://localhost:3000/login")
        print("=" * 60)

    except Exception as e:
        print(f"❌ Error setting up users: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    asyncio.run(setup_test_users())
