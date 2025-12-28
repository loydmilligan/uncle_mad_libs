"""Add feedback messages table

Revision ID: 006_feedback
Revises: 005_videos
Create Date: 2025-12-25

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20251225_006'
down_revision: Union[str, None] = '20251224_005'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    """Create feedback_messages table."""
    # Create feedback_messages table
    op.create_table(
        'feedback_messages',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),

        # Foreign keys
        sa.Column('uncle_mat_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('libber_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('submission_id', postgresql.UUID(as_uuid=True), nullable=False),

        # Feedback content
        sa.Column('encouragement_type', sa.String(length=20), nullable=False),
        sa.Column('message', sa.Text(), nullable=False),

        # Metadata
        sa.Column('is_read', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('read_at', sa.DateTime(timezone=True), nullable=True),

        # Primary key
        sa.PrimaryKeyConstraint('id'),

        # Foreign key constraints
        sa.ForeignKeyConstraint(
            ['uncle_mat_id'],
            ['users.id'],
            ondelete='CASCADE'
        ),
        sa.ForeignKeyConstraint(
            ['libber_id'],
            ['users.id'],
            ondelete='CASCADE'
        ),
        sa.ForeignKeyConstraint(
            ['submission_id'],
            ['word_submissions.id'],
            ondelete='CASCADE'
        ),
    )

    # Create indexes
    op.create_index(
        'ix_feedback_messages_uncle_mat_id',
        'feedback_messages',
        ['uncle_mat_id']
    )
    op.create_index(
        'ix_feedback_messages_libber_id',
        'feedback_messages',
        ['libber_id']
    )
    op.create_index(
        'ix_feedback_messages_submission_id',
        'feedback_messages',
        ['submission_id']
    )
    op.create_index(
        'ix_feedback_messages_encouragement_type',
        'feedback_messages',
        ['encouragement_type']
    )
    op.create_index(
        'ix_feedback_messages_is_read',
        'feedback_messages',
        ['is_read']
    )

    # Composite indexes for common queries
    op.create_index(
        'ix_feedback_messages_libber_is_read',
        'feedback_messages',
        ['libber_id', 'is_read']
    )
    op.create_index(
        'ix_feedback_messages_libber_created_at',
        'feedback_messages',
        ['libber_id', 'created_at']
    )


def downgrade() -> None:
    """Drop feedback_messages table."""
    op.drop_index('ix_feedback_messages_libber_created_at', table_name='feedback_messages')
    op.drop_index('ix_feedback_messages_libber_is_read', table_name='feedback_messages')
    op.drop_index('ix_feedback_messages_is_read', table_name='feedback_messages')
    op.drop_index('ix_feedback_messages_encouragement_type', table_name='feedback_messages')
    op.drop_index('ix_feedback_messages_submission_id', table_name='feedback_messages')
    op.drop_index('ix_feedback_messages_libber_id', table_name='feedback_messages')
    op.drop_index('ix_feedback_messages_uncle_mat_id', table_name='feedback_messages')
    op.drop_table('feedback_messages')
