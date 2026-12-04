"""add created_at default

Revision ID: 8d6cfd188b9a
Revises: 8ab3cd06885f
Create Date: 2026-12-04 19:18:09.468023

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '8d6cfd188b9a'
down_revision: Union[str, Sequence[str], None] = '8ab3cd06885f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.alter_column(
        "registrations",
        "created_at",
        server_default=sa.text("now()"),
    )


def downgrade() -> None:
    op.alter_column("registrations", "created_at", server_default=None)