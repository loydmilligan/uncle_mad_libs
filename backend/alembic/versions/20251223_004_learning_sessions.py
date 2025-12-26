"""Create learning sessions tables

Revision ID: 004_learning_sessions
Revises: 003_madlibs_blanks
Create Date: 2025-12-23

Tables:
- learning_sessions: Sets of 3 blanks for Libbers
- learning_activities: Educational content for each blank
- word_submissions: Libber word submissions with moderation
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '004_learning_sessions'
down_revision: Union[str, None] = '003_madlibs_blanks'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create learning sessions, activities, and word submissions tables."""

    # Create learning_sessions table
    op.create_table(
        'learning_sessions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('mad_lib_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('libber_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('session_number', sa.Integer(), nullable=False),
        sa.Column('blank_ids', postgresql.ARRAY(postgresql.UUID(as_uuid=True)), nullable=False),
        sa.Column('status', sa.String(length=20), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('feedback_shown', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('performance_score', sa.Integer(), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['mad_lib_id'], ['madlibs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['libber_id'], ['users.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Indexes for learning_sessions
    op.create_index('ix_learning_sessions_mad_lib_id', 'learning_sessions', ['mad_lib_id'])
    op.create_index('ix_learning_sessions_libber_id', 'learning_sessions', ['libber_id'])
    op.create_index('ix_learning_sessions_status', 'learning_sessions', ['status'])
    op.create_index('ix_learning_sessions_started_at', 'learning_sessions', ['started_at'])
    op.create_index('ix_learning_sessions_mad_lib_libber', 'learning_sessions', ['mad_lib_id', 'libber_id'])
    op.create_index('ix_learning_sessions_libber_status', 'learning_sessions', ['libber_id', 'status'])

    # Create learning_activities table
    op.create_table(
        'learning_activities',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('session_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('blank_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('activity_type', sa.String(length=30), nullable=False),
        sa.Column('blank_type', sa.String(length=20), nullable=False),
        sa.Column('activity_data', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('started_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completion_status', sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('performance_data', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['session_id'], ['learning_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['blank_id'], ['blanks.id'], ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Indexes for learning_activities
    op.create_index('ix_learning_activities_session_id', 'learning_activities', ['session_id'])
    op.create_index('ix_learning_activities_blank_id', 'learning_activities', ['blank_id'])
    op.create_index('ix_learning_activities_activity_type', 'learning_activities', ['activity_type'])
    op.create_index('ix_learning_activities_completed_at', 'learning_activities', ['completed_at'])
    op.create_index('ix_learning_activities_session_blank', 'learning_activities', ['session_id', 'blank_id'])

    # Create word_submissions table
    op.create_table(
        'word_submissions',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('blank_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('session_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('libber_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('word', sa.String(length=50), nullable=False),
        sa.Column('input_method', sa.String(length=10), nullable=False),
        sa.Column('transcription_confidence', sa.Float(), nullable=True),
        sa.Column('moderation_status', sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('moderation_flags', postgresql.ARRAY(sa.String()), nullable=False),
        sa.Column('video_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('is_final_selection', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=False),
        sa.Column('reviewed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['blank_id'], ['blanks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['session_id'], ['learning_sessions.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['libber_id'], ['users.id'], ondelete='CASCADE'),
        # Note: video_id FK will be added in later migration when videos table exists
        sa.PrimaryKeyConstraint('id')
    )

    # Indexes for word_submissions
    op.create_index('ix_word_submissions_blank_id', 'word_submissions', ['blank_id'])
    op.create_index('ix_word_submissions_session_id', 'word_submissions', ['session_id'])
    op.create_index('ix_word_submissions_libber_id', 'word_submissions', ['libber_id'])
    op.create_index('ix_word_submissions_moderation_status', 'word_submissions', ['moderation_status'])
    op.create_index('ix_word_submissions_is_final_selection', 'word_submissions', ['is_final_selection'])
    op.create_index('ix_word_submissions_submitted_at', 'word_submissions', ['submitted_at'])
    op.create_index('ix_word_submissions_blank_libber', 'word_submissions', ['blank_id', 'libber_id'])
    op.create_index('ix_word_submissions_video_id', 'word_submissions', ['video_id'], unique=True)


def downgrade() -> None:
    """Drop learning sessions, activities, and word submissions tables."""

    # Drop word_submissions table and indexes
    op.drop_index('ix_word_submissions_video_id', table_name='word_submissions')
    op.drop_index('ix_word_submissions_blank_libber', table_name='word_submissions')
    op.drop_index('ix_word_submissions_submitted_at', table_name='word_submissions')
    op.drop_index('ix_word_submissions_is_final_selection', table_name='word_submissions')
    op.drop_index('ix_word_submissions_moderation_status', table_name='word_submissions')
    op.drop_index('ix_word_submissions_libber_id', table_name='word_submissions')
    op.drop_index('ix_word_submissions_session_id', table_name='word_submissions')
    op.drop_index('ix_word_submissions_blank_id', table_name='word_submissions')
    op.drop_table('word_submissions')

    # Drop learning_activities table and indexes
    op.drop_index('ix_learning_activities_session_blank', table_name='learning_activities')
    op.drop_index('ix_learning_activities_completed_at', table_name='learning_activities')
    op.drop_index('ix_learning_activities_activity_type', table_name='learning_activities')
    op.drop_index('ix_learning_activities_blank_id', table_name='learning_activities')
    op.drop_index('ix_learning_activities_session_id', table_name='learning_activities')
    op.drop_table('learning_activities')

    # Drop learning_sessions table and indexes
    op.drop_index('ix_learning_sessions_libber_status', table_name='learning_sessions')
    op.drop_index('ix_learning_sessions_mad_lib_libber', table_name='learning_sessions')
    op.drop_index('ix_learning_sessions_started_at', table_name='learning_sessions')
    op.drop_index('ix_learning_sessions_status', table_name='learning_sessions')
    op.drop_index('ix_learning_sessions_libber_id', table_name='learning_sessions')
    op.drop_index('ix_learning_sessions_mad_lib_id', table_name='learning_sessions')
    op.drop_table('learning_sessions')
