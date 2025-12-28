"""Initial migration - users, groups, group_members

Revision ID: 001
Revises:
Create Date: 2025-12-22 12:00:00

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20251222_001'
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create enum types - testing deleting these to fix migrations issues 
    # op.execute("CREATE TYPE userrole AS ENUM ('uncle_mat', 'libber')")
    # op.execute("CREATE TYPE groupmemberstatus AS ENUM ('active', 'invited', 'inactive')")
    userrole = postgresql.ENUM('uncle_mat', 'libber', name='userrole', create_type=False)
    userrole.create(op.get_bind(), checkfirst=True)

    groupmemberstatus = postgresql.ENUM('active', 'invited', 'inactive', name='groupmemberstatus', create_type=False)
    groupmemberstatus.create(op.get_bind(), checkfirst=True)


    # Create users table
    op.create_table(
        'users',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('email', sa.String(255), unique=True, nullable=False, index=True),
        sa.Column('password_hash', sa.String(255), nullable=False),
        # sa.Column('role', postgresql.ENUM('uncle_mat', 'libber', name='userrole'), nullable=False, index=True),
        sa.Column('role', userrole, nullable=False, index=True),
        # sa.Column('role', postgresql.ENUM('uncle_mat', 'libber', name='userrole', create_type=False), nullable=False, index=True),
        sa.Column('display_name', sa.String(100), nullable=False),
        sa.Column('avatar_url', sa.String(500), nullable=True),
        sa.Column('age', sa.Integer(), nullable=True),
        sa.Column('last_login', sa.DateTime(timezone=True), nullable=True),
        sa.Column('preferences', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    )

    # Create groups table
    op.create_table(
        'groups',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('created_by', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=False, index=True),
        sa.Column('settings', postgresql.JSONB(astext_type=sa.Text()), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    )

    # Create group_members table
    op.create_table(
        'group_members',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True, nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('users.id'), nullable=False, index=True),
        sa.Column('group_id', postgresql.UUID(as_uuid=True), sa.ForeignKey('groups.id'), nullable=False, index=True),
        sa.Column('role_in_group', postgresql.ENUM('uncle_mat', 'libber', name='userrole', create_type=False), nullable=False),
        sa.Column('status', postgresql.ENUM('active', 'invited', 'inactive', name='groupmemberstatus', create_type=False), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.UniqueConstraint('user_id', 'group_id', name='uq_user_group'),
    )


def downgrade() -> None:
    op.drop_table('group_members')
    op.drop_table('groups')
    op.drop_table('users')
    op.execute('DROP TYPE groupmemberstatus')
    op.execute('DROP TYPE userrole')
