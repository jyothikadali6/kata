"""change_booking_status_to_varchar

Revision ID: d44181eb830c
Revises: 0001
Create Date: 2026-12-11 07:25:49.113351

The original migration created the status column as a PostgreSQL native
enum type (bookingstatus).  SQLAlchemy's asyncpg dialect sends enum values
as VARCHAR which triggers a type-mismatch error.  This migration converts
the column to plain VARCHAR(20) and drops the enum type.
"""
from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op

revision: str = "d44181eb830c"
down_revision: Union[str, None] = "0001"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # 1. Add a temporary text column
    op.add_column("bookings", sa.Column("status_tmp", sa.String(20), nullable=True))

    # 2. Copy existing values (cast enum → text)
    op.execute("UPDATE bookings SET status_tmp = status::text")

    # 3. Drop the old enum column
    op.drop_column("bookings", "status")

    # 4. Rename the temp column to status
    op.alter_column("bookings", "status_tmp", new_column_name="status",
                    nullable=False, server_default="confirmed")

    # 5. Drop the now-unused PostgreSQL enum type
    op.execute("DROP TYPE IF EXISTS bookingstatus")


def downgrade() -> None:
    # Recreate the enum type and convert the column back
    op.execute("CREATE TYPE bookingstatus AS ENUM ('confirmed', 'cancelled')")
    op.add_column("bookings", sa.Column("status_tmp",
                  sa.Enum("confirmed", "cancelled", name="bookingstatus"), nullable=True))
    op.execute("UPDATE bookings SET status_tmp = status::bookingstatus")
    op.drop_column("bookings", "status")
    op.alter_column("bookings", "status_tmp", new_column_name="status",
                    nullable=False, server_default="confirmed")
