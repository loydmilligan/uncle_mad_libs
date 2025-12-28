"""Add storybooks and storybook_assets tables

Revision ID: 20251226_007
Revises: 20251225_006
Create Date: 2025-12-26

"""
from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql

# revision identifiers, used by Alembic.
revision = '20251226_007'
down_revision = '20251225_006'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Create enum types
    asset_type = postgresql.ENUM('video', 'image', 'audio', name='assettype', create_type=False)
    asset_type.create(op.get_bind(), checkfirst=True)

    narration_type = postgresql.ENUM('none', 'recorded', 'tts', 'hybrid', name='narrationtype', create_type=False)
    narration_type.create(op.get_bind(), checkfirst=True)

    storybook_status = postgresql.ENUM(
        'draft', 'assembling', 'assembled', 'published', 'archived',
        name='storybookstatus',
        create_type=False
    )
    storybook_status.create(op.get_bind(), checkfirst=True)

    # Create storybooks table
    op.create_table(
        'storybooks',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('madlib_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('uncle_mat_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('title', sa.String(length=200), nullable=False),
        sa.Column('description', sa.Text(), nullable=True),
        sa.Column('status', postgresql.ENUM(
            'draft', 'assembling', 'assembled', 'published', 'archived',
            name='storybookstatus',
            create_type=False
        ), nullable=False),
        sa.Column('narration_type', postgresql.ENUM(
            'none', 'recorded', 'tts', 'hybrid',
            name='narrationtype',
            create_type=False
        ), nullable=False),
        sa.Column('narration_url', sa.String(length=500), nullable=True),
        sa.Column('narration_duration', sa.Float(), nullable=True),
        sa.Column('timeline', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('published_url', sa.String(length=500), nullable=True),
        sa.Column('published_at', sa.DateTime(), nullable=True),
        sa.Column('total_duration', sa.Float(), nullable=True),
        sa.Column('view_count', sa.Integer(), nullable=False),
        sa.Column('extra_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['madlib_id'], ['madlibs.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['uncle_mat_id'], ['users.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_storybooks_madlib_id', 'storybooks', ['madlib_id'])
    op.create_index('ix_storybooks_uncle_mat_id', 'storybooks', ['uncle_mat_id'])
    op.create_index('ix_storybooks_status', 'storybooks', ['status'])
    op.create_index('ix_storybooks_published_at', 'storybooks', ['published_at'])

    # Create storybook_assets table
    op.create_table(
        'storybook_assets',
        sa.Column('id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('storybook_id', postgresql.UUID(as_uuid=True), nullable=False),
        sa.Column('video_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('submission_id', postgresql.UUID(as_uuid=True), nullable=True),
        sa.Column('asset_type', postgresql.ENUM(
            'video', 'image', 'audio',
            name='assettype',
            create_type=False
        ), nullable=False),
        sa.Column('asset_url', sa.String(length=500), nullable=False),
        sa.Column('thumbnail_url', sa.String(length=500), nullable=True),
        sa.Column('position', sa.Integer(), nullable=False),
        sa.Column('duration', sa.Float(), nullable=True),
        sa.Column('title', sa.String(length=200), nullable=True),
        sa.Column('caption', sa.Text(), nullable=True),
        sa.Column('generation_prompt', sa.Text(), nullable=True),
        sa.Column('generation_params', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('extra_metadata', postgresql.JSONB(astext_type=sa.Text()), nullable=False),
        sa.Column('created_at', sa.DateTime(), nullable=False),
        sa.Column('updated_at', sa.DateTime(), nullable=False),
        sa.ForeignKeyConstraint(['storybook_id'], ['storybooks.id'], ondelete='CASCADE'),
        sa.ForeignKeyConstraint(['video_id'], ['videos.id'], ),
        sa.ForeignKeyConstraint(['submission_id'], ['word_submissions.id'], ),
        sa.PrimaryKeyConstraint('id')
    )
    op.create_index('ix_storybook_assets_storybook_id', 'storybook_assets', ['storybook_id'])
    op.create_index('ix_storybook_assets_position', 'storybook_assets', ['storybook_id', 'position'])
    op.create_index('ix_storybook_assets_asset_type', 'storybook_assets', ['asset_type'])


def downgrade() -> None:
    op.drop_index('ix_storybook_assets_asset_type', table_name='storybook_assets')
    op.drop_index('ix_storybook_assets_position', table_name='storybook_assets')
    op.drop_index('ix_storybook_assets_storybook_id', table_name='storybook_assets')
    op.drop_table('storybook_assets')

    op.drop_index('ix_storybooks_published_at', table_name='storybooks')
    op.drop_index('ix_storybooks_status', table_name='storybooks')
    op.drop_index('ix_storybooks_uncle_mat_id', table_name='storybooks')
    op.drop_index('ix_storybooks_madlib_id', table_name='storybooks')
    op.drop_table('storybooks')

    # Drop enum types
    sa.Enum(name='storybookstatus').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='narrationtype').drop(op.get_bind(), checkfirst=True)
    sa.Enum(name='assettype').drop(op.get_bind(), checkfirst=True)
