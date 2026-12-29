"""create looms and strands"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = '0001'
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.create_table('looms',
    sa.Column('id', sa.BigInteger(), sa.Identity(always=True), nullable=False),
    sa.Column('name', sa.Text(), nullable=False),
    sa.Column('goal', sa.Text(), server_default='', nullable=False),
    sa.Column('problem', sa.Text(), server_default='', nullable=False),
    sa.Column('limits', sa.ARRAY(sa.Text()), server_default=sa.text("'{}'"), nullable=False),
    sa.Column('archived_at', sa.DateTime(timezone=True), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("btrim(name) <> ''", name=op.f('looms_name_check')),
    sa.PrimaryKeyConstraint('id', name=op.f('looms_pkey'))
    )
    op.create_table('strands',
    sa.Column('id', sa.BigInteger(), sa.Identity(always=True), nullable=False),
    sa.Column('kind', sa.Text(), nullable=False),
    sa.Column('title', sa.Text(), nullable=False),
    sa.Column('content', sa.Text(), nullable=False),
    sa.Column('source_label', sa.Text(), server_default='', nullable=False),
    sa.Column('source_url', sa.Text(), nullable=True),
    sa.Column('created_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("btrim(title) <> ''", name=op.f('strands_title_check')),
    sa.CheckConstraint("kind IN ('paper', 'note', 'article', 'social', 'media')", name=op.f('strands_kind_check')),
    sa.PrimaryKeyConstraint('id', name=op.f('strands_pkey'))
    )
    op.create_table('loom_strands',
    sa.Column('loom_id', sa.BigInteger(), nullable=False),
    sa.Column('strand_id', sa.BigInteger(), nullable=False),
    sa.Column('takeaway', sa.Text(), nullable=True),
    sa.Column('added_by', sa.Text(), server_default='me', nullable=False),
    sa.Column('added_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.Column('updated_at', sa.DateTime(timezone=True), server_default=sa.text('now()'), nullable=False),
    sa.CheckConstraint("added_by IN ('me', 'loomis')", name=op.f('loom_strands_added_by_check')),
    sa.ForeignKeyConstraint(['loom_id'], ['looms.id'], name=op.f('loom_strands_loom_id_fkey'), ondelete='CASCADE'),
    sa.ForeignKeyConstraint(['strand_id'], ['strands.id'], name=op.f('loom_strands_strand_id_fkey'), ondelete='CASCADE'),
    sa.PrimaryKeyConstraint('loom_id', 'strand_id', name=op.f('loom_strands_pkey'))
    )
    op.create_index('loom_strands_strand_id_idx', 'loom_strands', ['strand_id'], unique=False)


def downgrade() -> None:
    op.drop_index('loom_strands_strand_id_idx', table_name='loom_strands')
    op.drop_table('loom_strands')
    op.drop_table('strands')
    op.drop_table('looms')
