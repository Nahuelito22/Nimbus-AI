"""Add indice_riesgo table

Revision ID: c3d1f0a7b2e4
Revises: a44a048587d5
Create Date: 2026-12-30

"""
from alembic import op
import sqlalchemy as sa


revision = 'c3d1f0a7b2e4'
down_revision = 'a44a048587d5'
branch_labels = None
depends_on = None


def upgrade():
    op.create_table(
        'indice_riesgo',
        sa.Column('id', sa.Integer(), nullable=False),
        sa.Column('fecha_objetivo', sa.Date(), nullable=False),
        sa.Column('zona', sa.String(length=30), nullable=False),
        sa.Column('nivel', sa.String(length=10), nullable=False),
        sa.Column('lluvia_mm', sa.Float(), nullable=False),
        sa.Column('corrida', sa.DateTime(), nullable=False),
        sa.Column('version_regla', sa.String(length=20), nullable=False),
        sa.Column('emitido_en', sa.DateTime(), nullable=False),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('fecha_objetivo', 'zona', 'version_regla', name='uq_indice_riesgo_dia_zona_regla'),
    )


def downgrade():
    op.drop_table('indice_riesgo')
