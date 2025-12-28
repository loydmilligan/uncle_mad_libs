"""Create notifications table

Revision ID: 20251227_008
Revises: 20251223_002
Create Date: 2025-12-27 00:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20251227_008'
down_revision: Union[str, None] = '18ce6bbe59bf'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Note: Enum types should already exist from enums.py model definitions
    # If running fresh, they will be created automatically by SQLAlchemy
    pass

    # Create notifications table
    op.create_table(
        'notifications',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('notification_type', sa.Enum('new_blanks', 'video_ready', 'story_complete', 'feedback_received', 'session_reminder', name='notificationtype', create_type=False), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('body', sa.Text(), nullable=False),
        sa.Column('related_entity_type', sa.Enum('mad_lib', 'video', 'story_book', 'feedback_message', 'learning_session', name='relatedentitytype', create_type=False), nullable=True),
        sa.Column('related_entity_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('read_status', sa.Boolean(), nullable=False, server_default='false'),
        sa.Column('sent_via', postgresql.ARRAY(sa.String()), nullable=False, server_default='{}'),
        sa.Column('push_notification_id', sa.String(length=200), nullable=True),
        sa.Column('email_message_id', sa.String(length=200), nullable=True),
        sa.Column('created_at', sa.DateTime(), server_default=sa.text('now()'), nullable=False),
        sa.Column('sent_at', sa.DateTime(), nullable=True),
        sa.Column('read_at', sa.DateTime(), nullable=True),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes
    op.create_index(op.f('ix_notifications_id'), 'notifications', ['id'], unique=False)
    op.create_index(op.f('ix_notifications_user_id'), 'notifications', ['user_id'], unique=False)
    op.create_index(op.f('ix_notifications_notification_type'), 'notifications', ['notification_type'], unique=False)
    op.create_index(op.f('ix_notifications_read_status'), 'notifications', ['read_status'], unique=False)
    op.create_index(op.f('ix_notifications_created_at'), 'notifications', ['created_at'], unique=False)

    # Create composite index for common query pattern (user_id + read_status)
    op.create_index(
        'ix_notifications_user_read_status',
        'notifications',
        ['user_id', 'read_status'],
        unique=False
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_notifications_user_read_status', table_name='notifications')
    op.drop_index(op.f('ix_notifications_created_at'), table_name='notifications')
    op.drop_index(op.f('ix_notifications_read_status'), table_name='notifications')
    op.drop_index(op.f('ix_notifications_notification_type'), table_name='notifications')
    op.drop_index(op.f('ix_notifications_user_id'), table_name='notifications')
    op.drop_index(op.f('ix_notifications_id'), table_name='notifications')

    # Drop table
    op.drop_table('notifications')

    # Drop enums
    sa.Enum(name='relatedentitytype').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='notificationchannel').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='notificationtype').drop(op.get_bind(), checkfirst=True)
