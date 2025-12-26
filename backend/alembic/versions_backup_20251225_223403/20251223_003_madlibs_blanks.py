"""Add madlibs and blanks tables

Revision ID: 003_madlibs_blanks
Revises: 002_stories
Create Date: 2025-12-23

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision: str = '003_madlibs_blanks'
down_revision: Union[str, None] = '002_stories'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create madlib_status enum
    madlib_status = postgresql.ENUM(
        'draft', 'submitted', 'in_progress', 'completed',
        name='madlib_status',
        create_type=False
    )
    madlib_status.create(op.get_bind(), checkfirst=True)

    # Create blank_type enum
    blank_type = postgresql.ENUM(
        'noun', 'proper_noun', 'verb', 'adjective', 'adverb',
        'interjection', 'interrogative',
        'homophone', 'synonym', 'antonym', 'rhyme',
        name='blank_type',
        create_type=False
    )
    blank_type.create(op.get_bind(), checkfirst=True)

    # Create blank_status enum
    blank_status = postgresql.ENUM(
        'pending', 'in_session', 'submitted', 'finalized',
        name='blank_status',
        create_type=False
    )
    blank_status.create(op.get_bind(), checkfirst=True)

    # Create madlibs table
    op.create_table(
        'madlibs',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('story_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('group_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('submitted_by', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('total_blanks', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('blanks_completed', sa.Integer(), nullable=False, server_default='0'),
        sa.Column('status', sa.Enum('draft', 'submitted', 'in_progress', 'completed', name='madlib_status'), nullable=False, server_default='draft'),
        sa.Column('submitted_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('completed_at', sa.DateTime(timezone=True), nullable=True),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['group_id'], ['groups.id'], name='fk_madlibs_group_id'),
        sa.ForeignKeyConstraint(['story_id'], ['stories.id'], name='fk_madlibs_story_id'),
        sa.ForeignKeyConstraint(['submitted_by'], ['users.id'], name='fk_madlibs_submitted_by'),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('story_id', name='uq_madlibs_story_id')
    )

    # Create indexes for madlibs
    op.create_index('ix_madlibs_group_id_status', 'madlibs', ['group_id', 'status'])
    op.create_index('ix_madlibs_submitted_at', 'madlibs', ['submitted_at'])

    # Create blanks table
    op.create_table(
        'blanks',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('mad_lib_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('position_in_story', sa.Integer(), nullable=False),
        sa.Column('context_before', sa.String(50), nullable=False, server_default=''),
        sa.Column('context_after', sa.String(50), nullable=False, server_default=''),
        sa.Column('blank_type', sa.Enum(
            'noun', 'proper_noun', 'verb', 'adjective', 'adverb',
            'interjection', 'interrogative',
            'homophone', 'synonym', 'antonym', 'rhyme',
            name='blank_type'
        ), nullable=False),
        sa.Column('original_word', sa.String(100), nullable=False),
        sa.Column('hint', sa.Text(), nullable=True),
        sa.Column('reference_word', sa.String(100), nullable=True),
        sa.Column('reference_position', sa.Integer(), nullable=True),
        sa.Column('educational_content', postgresql.JSONB(astext_type=sa.Text()), nullable=False, server_default='{}'),
        sa.Column('final_word_submission_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('status', sa.Enum('pending', 'in_session', 'submitted', 'finalized', name='blank_status'), nullable=False, server_default='pending'),
        sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
        sa.ForeignKeyConstraint(['mad_lib_id'], ['madlibs.id'], name='fk_blanks_mad_lib_id', ondelete='CASCADE'),
        sa.PrimaryKeyConstraint('id')
    )

    # Create indexes for blanks
    op.create_index('ix_blanks_mad_lib_id_position', 'blanks', ['mad_lib_id', 'position_in_story'])
    op.create_index('ix_blanks_mad_lib_id_status', 'blanks', ['mad_lib_id', 'status'])
    op.create_index('ix_blanks_blank_type', 'blanks', ['blank_type'])
    op.create_index('ix_blanks_reference_word', 'blanks', ['reference_word'])


def downgrade() -> None:
    # Drop indexes
    op.drop_index('ix_blanks_reference_word', table_name='blanks')
    op.drop_index('ix_blanks_blank_type', table_name='blanks')
    op.drop_index('ix_blanks_mad_lib_id_status', table_name='blanks')
    op.drop_index('ix_blanks_mad_lib_id_position', table_name='blanks')
    op.drop_index('ix_madlibs_submitted_at', table_name='madlibs')
    op.drop_index('ix_madlibs_group_id_status', table_name='madlibs')

    # Drop tables
    op.drop_table('blanks')
    op.drop_table('madlibs')

    # Drop enums
    op.execute('DROP TYPE IF EXISTS blank_status')
    op.execute('DROP TYPE IF EXISTS blank_type')
    op.execute('DROP TYPE IF EXISTS madlib_status')
