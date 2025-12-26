"""Create videos table

Revision ID: 005_videos
Revises: 004_learning_sessions
Create Date: 2025-12-24

Tables:
- videos: AI-generated cartoon videos for Libber word submissions
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20251224_005'
down_revision: Union[str, None] = '20251223_004'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create videos table."""

    video_status_enum = postgresql.ENUM(
        'pending', 'processing', 'completed', 'failed',
        name='video_generation_status',
        create_type=False,
    )
    video_status_enum.create(op.get_bind(), checkfirst=True)

    # Create videos table
    op.create_table(
        'videos',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('word_submission_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('libber_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('session_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('prompt_text', sa.Text(), nullable=False),
        sa.Column('generation_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('runway_task_id', sa.String(length=200), nullable=True),
        sa.Column('status', video_status_enum, nullable=False, server_default='pending'),
        sa.Column('processing_started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('failed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('s3_key', sa.String(length=500), nullable=True),
        sa.Column('cdn_url', sa.String(length=500), nullable=True),
        sa.Column('duration_seconds', sa.Integer(), nullable=True),
        sa.Column('file_size_bytes', sa.Integer(), nullable=True),
        sa.Column('error_message', sa.Text(), nullable=True),
        sa.Column('retry_count', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['word_submission_id'], ['word_submissions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['libber_id'], ['users.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['session_id'], ['learning_sessions.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Indexes for videos
    op.create_index('ix_videos_word_submission_id', 'videos', ['word_submission_id'])
    op.create_index('ix_videos_libber_id', 'videos', ['libber_id'])
    op.create_index('ix_videos_session_id', 'videos', ['session_id'])
    op.create_index('ix_videos_runway_task_id', 'videos', ['runway_task_id'])
    op.create_index('ix_videos_status', 'videos', ['status'])

    # Composite indexes for common queries
    op.create_index(
        'ix_videos_libber_status',
        'videos',
        ['libber_id', 'status']
    )
    op.create_index(
        'ix_videos_session_status',
        'videos',
        ['session_id', 'status']
    )

    op.create_foreign_key(
        'fk_word_submissions_video_id',
        'word_submissions',
        'videos',
        ['video_id'],
        ['id'],
        ondelete='SET NULL',
    )


def downgrade() -> None:
    """Drop videos table."""

    op.drop_constraint('fk_word_submissions_video_id', 'word_submissions', type_='foreignkey')

    # Drop indexes
    op.drop_index('ix_videos_session_status', table_name='videos')
    op.drop_index('ix_videos_libber_status', table_name='videos')
    op.drop_index('ix_videos_status', table_name='videos')
    op.drop_index('ix_videos_runway_task_id', table_name='videos')
    op.drop_index('ix_videos_session_id', table_name='videos')
    op.drop_index('ix_videos_libber_id', table_name='videos')
    op.drop_index('ix_videos_word_submission_id', table_name='videos')

    # Drop table
    op.drop_table('videos')

    video_status_enum = postgresql.ENUM(name='video_generation_status')
    video_status_enum.drop(op.get_bind(), checkfirst=True)
