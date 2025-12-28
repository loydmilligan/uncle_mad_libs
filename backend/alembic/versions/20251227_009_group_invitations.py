"""Add group_invitations table

Revision ID: 20251227_009
Revises: 20251227_008
Create Date: 2025-12-27 03:30:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '20251227_009'
down_revision: Union[str, None] = '20251227_008'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create group_invitations table
    op.create_table(
        'group_invitations',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('group_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('invited_by_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('invited_user_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('role_in_group', sa.String(length=20), nullable=False),
        sa.Column('message', sa.Text(), nullable=True),
        sa.Column('status', sa.String(length=20), nullable=False, server_default='pending'),
        sa.Column('expires_at', sa.DateTime(), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.Column('updated_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.ForeignKeyConstraint(['group_id'], ['groups.id'], name='fk_group_invitations_group_id'),
        sa.ForeignKeyConstraint(['invited_by_id'], ['users.id'], name='fk_group_invitations_invited_by_id'),
        sa.ForeignKeyConstraint(['invited_user_id'], ['users.id'], name='fk_group_invitations_invited_user_id'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes
    op.create_index('ix_group_invitations_id', 'group_invitations', ['id'])
    op.create_index('ix_group_invitations_group_id', 'group_invitations', ['group_id'])
    op.create_index('ix_group_invitations_invited_by_id', 'group_invitations', ['invited_by_id'])
    op.create_index('ix_group_invitations_invited_user_id', 'group_invitations', ['invited_user_id'])
    op.create_index('ix_group_invitations_created_at', 'group_invitations', ['created_at'])

    # Create composite index for pending invitations by user
    op.create_index(
        'ix_group_invitations_user_status',
        'group_invitations',
        ['invited_user_id', 'status']
    )


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_group_invitations_user_status', table_name='group_invitations')
    op.drop_index('ix_group_invitations_created_at', table_name='group_invitations')
    op.drop_index('ix_group_invitations_invited_user_id', table_name='group_invitations')
    op.drop_index('ix_group_invitations_invited_by_id', table_name='group_invitations')
    op.drop_index('ix_group_invitations_group_id', table_name='group_invitations')
    op.drop_index('ix_group_invitations_id', table_name='group_invitations')

    # Drop table
    op.drop_table('group_invitations')
