"""Add active_story_id to groups and activated_at to stories

Revision ID: 20251227_010
Revises: 20251227_009
Create Date: 2025-12-27 13:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20251227_010'
down_revision: Union[str, None] = '20251227_009'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add active_story_id column to groups table
    # This enforces one active story per group at a time
    op.add_column(
        'groups',
        sa.Column(
            'active_story_id',
            postgresql.UUID(as_uuid=True),
            nullable=True
        )
    )

    # Add foreign key constraint with use_alter to avoid circular dependency
    op.create_foreign_key(
        'fk_groups_active_story',
        'groups',
        'stories',
        ['active_story_id'],
        ['id'],
        ondelete='SET NULL'
    )

    # Add index for active_story_id
    op.create_index(
        'ix_groups_active_story_id',
        'groups',
        ['active_story_id']
    )

    # Add activated_at column to stories table
    # Records when Libbers first engaged with this story
    op.add_column(
        'stories',
        sa.Column(
            'activated_at',
            sa.DateTime(timezone=True),
            nullable=True
        )
    )

    # Add index for activated_at (useful for queries on activation history)
    op.create_index(
        'ix_stories_activated_at',
        'stories',
        ['activated_at']
    )


def downgrade() -> None:
    # Drop index on stories.activated_at
    op.drop_index('ix_stories_activated_at', table_name='stories')

    # Drop activated_at column from stories
    op.drop_column('stories', 'activated_at')

    # Drop index on groups.active_story_id
    op.drop_index('ix_groups_active_story_id', table_name='groups')

    # Drop foreign key constraint
    op.drop_constraint('fk_groups_active_story', 'groups', type_='foreignkey')

    # Drop active_story_id column from groups
    op.drop_column('groups', 'active_story_id')
