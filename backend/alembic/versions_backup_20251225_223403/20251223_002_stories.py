"""Add stories table

Revision ID: 20251223_002
Revises: 20251222_001
Create Date: 2025-12-23

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '20251223_002'
down_revision = '20251222_001'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create story_type enum
    story_type_enum = postgresql.ENUM(
        'fairy_tale',
        'moral_story',
        'short_story',
        name='story_type',
        create_type=False
    )
    story_type_enum.create(op.get_bind(), checkfirst=True)

    # Create story_status enum
    story_status_enum = postgresql.ENUM(
        'draft',
        'finalized',
        'madlibized',
        'completed',
        name='story_status',
        create_type=False
    )
    story_status_enum.create(op.get_bind(), checkfirst=True)

    # Create stories table
    op.create_table(
        'stories',
        sa.Column('id', postgresql.UUID(as_uuid=True), primary_key=True),
        sa.Column('group_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_by', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('story_type', story_type_enum, nullable=False),
        sa.Column('story_text', sa.Text(), nullable=False),
        sa.Column('story_elements', postgresql.JSONB(), nullable=False, server_default='{}'),
        sa.Column('status', story_status_enum, nullable=False, server_default='draft'),
        sa.Column('finalized_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.func.now(), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.func.now(), onupdate=sa.func.now(), nullable=False),
        sa.ForeignKeyConstraint(['group_id'], ['groups.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['created_by'], ['users.id'], ondelete='CASCADE'),
    )

    # Create indexes
    op.create_index('ix_stories_group_id', 'stories', ['group_id'])
    op.create_index('ix_stories_created_by', 'stories', ['created_by'])
    op.create_index('ix_stories_story_type', 'stories', ['story_type'])
    op.create_index('ix_stories_status', 'stories', ['status'])
    op.create_index('ix_stories_group_id_status', 'stories', ['group_id', 'status'])
    op.create_index('ix_stories_created_at', 'stories', ['created_at'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_stories_created_at', table_name='stories')
    op.drop_index('ix_stories_group_id_status', table_name='stories')
    op.drop_index('ix_stories_status', table_name='stories')
    op.drop_index('ix_stories_story_type', table_name='stories')
    op.drop_index('ix_stories_created_by', table_name='stories')
    op.drop_index('ix_stories_group_id', table_name='stories')

    # Drop table
    op.drop_table('stories')

    # Drop enums
    story_status_enum = postgresql.ENUM(name='story_status')
    story_status_enum.drop(op.get_bind(), checkfirst=True)

    story_type_enum = postgresql.ENUM(name='story_type')
    story_type_enum.drop(op.get_bind(), checkfirst=True)
