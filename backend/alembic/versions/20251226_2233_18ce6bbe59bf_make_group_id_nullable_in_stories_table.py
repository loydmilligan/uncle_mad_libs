"""Make group_id nullable in stories table

Revision ID: 18ce6bbe59bf
Revises: 20251226_007
Create Date: 2025-12-26 22:33:11.118728

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '18ce6bbe59bf'
down_revision: Union[str, None] = '20251226_007'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Make group_id nullable in stories table
    op.alter_column('stories', 'group_id',
               existing_type=sa.UUID(),
               nullable=True)


def downgrade() -> None:
    # Make group_id required again
    op.alter_column('stories', 'group_id',
               existing_type=sa.UUID(),
               nullable=False)
