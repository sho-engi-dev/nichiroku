"""create initial tables

Revision ID: 0001
Revises:
Create Date: 2026-12-06

DB の制約では表せず、アプリ側で守るルール:
- 計測中（work_ended_at が NULL）の作業ログは利用者ごとに1件まで
- parent_task_id と subtask_position は両方 NULL か両方値あり
  MySQL では ON DELETE CASCADE の外部キー列を CHECK 制約に使えない
- サブタスクは1階層まで
- report_body のキーはその利用者の heading_id
"""
from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

# 既定の ai_ci だと「はは」と「ぱぱ」が同じ扱いになるので as_ci にする
TABLE_OPTIONS = {
    "mysql_engine": "InnoDB",
    "mysql_charset": "utf8mb4",
    "mysql_collate": "utf8mb4_0900_as_ci",
}


def timestamps() -> list[sa.Column]:
    return [
        sa.Column("created_at", sa.DateTime(), nullable=False, server_default=sa.text("CURRENT_TIMESTAMP")),
        sa.Column(
            "updated_at",
            sa.DateTime(),
            nullable=False,
            server_default=sa.text("CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP"),
        ),
    ]


def foreign_key(
    child_table: str, column: str, parent_table: str, parent_column: str | None = None
) -> sa.ForeignKeyConstraint:
    return sa.ForeignKeyConstraint(
        [column],
        [f"{parent_table}.{parent_column or column}"],
        name=f"fk_{child_table}_{column}",
        ondelete="CASCADE",
    )


def upgrade() -> None:
    op.create_table(
        "users",
        sa.Column("user_id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("user_name", sa.String(100), nullable=False),
        sa.Column("email", sa.String(255), nullable=False),
        sa.Column("password_hash", sa.String(255), nullable=True),
        sa.Column("google_sub", sa.String(255), nullable=True),
        sa.Column("time_zone", sa.String(64), nullable=False, server_default="Asia/Tokyo"),
        sa.Column("color_theme", sa.Enum("light", "dark"), nullable=False, server_default="light"),
        sa.Column("week_start_day", sa.Enum("monday", "sunday"), nullable=False, server_default="monday"),
        *timestamps(),
        sa.UniqueConstraint("email", name="uq_users_email"),
        sa.UniqueConstraint("google_sub", name="uq_users_google_sub"),
        sa.CheckConstraint(
            "password_hash IS NOT NULL OR google_sub IS NOT NULL",
            name="ck_users_has_login_method",
        ),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "reminders",
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("reminder_kind", sa.Enum("report", "due", "habit"), nullable=False),
        sa.Column("is_reminder_enabled", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        sa.Column("reminder_send_time", sa.Time(), nullable=True),
        sa.Column("reminder_last_sent_date", sa.Date(), nullable=True),
        *timestamps(),
        sa.PrimaryKeyConstraint("user_id", "reminder_kind"),
        foreign_key("reminders", "user_id", "users"),
        # 習慣の声かけだけは送信時刻を持たない
        sa.CheckConstraint(
            "(reminder_kind = 'habit') = (reminder_send_time IS NULL)",
            name="ck_reminders_send_time_by_kind",
        ),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "tags",
        sa.Column("tag_id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("tag_name", sa.String(50), nullable=False),
        sa.Column("tag_color", sa.String(20), nullable=True),
        *timestamps(),
        foreign_key("tags", "user_id", "users"),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "tasks",
        sa.Column("task_id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("parent_task_id", sa.BigInteger(), nullable=True),
        # 外部キーにすると、最初の回を消したときにほかの回まで消えてしまう
        sa.Column("repeat_group_id", sa.BigInteger(), nullable=True),
        sa.Column("task_title", sa.String(255), nullable=False),
        sa.Column("task_memo", sa.Text(), nullable=False, server_default=sa.text("('')")),
        sa.Column("task_status", sa.Enum("todo", "in_progress"), nullable=False, server_default="todo"),
        sa.Column("due_date", sa.Date(), nullable=True),
        sa.Column("task_priority", sa.Enum("high", "medium", "low"), nullable=True),
        sa.Column("repeat_frequency", sa.Enum("daily", "weekly", "monthly"), nullable=True),
        sa.Column("completed_at", sa.DateTime(), nullable=True),
        sa.Column("is_excluded_from_report", sa.Boolean(), nullable=False, server_default=sa.text("0")),
        sa.Column("subtask_position", sa.Integer(), nullable=True),
        *timestamps(),
        foreign_key("tasks", "user_id", "users"),
        foreign_key("tasks", "parent_task_id", "tasks", "task_id"),
        # 次回の期限を今回の期限から決めるため
        sa.CheckConstraint(
            "repeat_frequency IS NULL OR due_date IS NOT NULL",
            name="ck_tasks_repeat_needs_due_date",
        ),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "task_tags",
        sa.Column("task_id", sa.BigInteger(), nullable=False),
        sa.Column("tag_id", sa.BigInteger(), nullable=False),
        sa.PrimaryKeyConstraint("task_id", "tag_id"),
        foreign_key("task_tags", "task_id", "tasks"),
        foreign_key("task_tags", "tag_id", "tags"),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "work_logs",
        sa.Column("work_log_id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("task_id", sa.BigInteger(), nullable=False),
        sa.Column("work_started_at", sa.DateTime(), nullable=False),
        sa.Column("work_ended_at", sa.DateTime(), nullable=True),
        *timestamps(),
        foreign_key("work_logs", "task_id", "tasks"),
        sa.CheckConstraint(
            "work_ended_at IS NULL OR work_ended_at >= work_started_at",
            name="ck_work_logs_end_after_start",
        ),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "reports",
        sa.Column("report_id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("report_date", sa.Date(), nullable=False),
        sa.Column("report_body", sa.JSON(), nullable=False, server_default=sa.text("(JSON_OBJECT())")),
        sa.Column("submitted_at", sa.DateTime(), nullable=True),
        *timestamps(),
        foreign_key("reports", "user_id", "users"),
        **TABLE_OPTIONS,
    )

    op.create_table(
        "report_headings",
        sa.Column("heading_id", sa.BigInteger(), primary_key=True, autoincrement=True),
        sa.Column("user_id", sa.BigInteger(), nullable=False),
        sa.Column("heading_kind", sa.Enum("done", "tomorrow", "note", "custom"), nullable=False),
        sa.Column("heading_label", sa.String(100), nullable=False),
        sa.Column("heading_position", sa.Integer(), nullable=False),
        sa.Column("is_heading_active", sa.Boolean(), nullable=False, server_default=sa.text("1")),
        *timestamps(),
        foreign_key("report_headings", "user_id", "users"),
        **TABLE_OPTIONS,
    )

    # MySQL は外部キー用の自動インデックスを、代わりに使えるインデックスができると消してしまう。
    # 外部キーの確認が別のインデックスに乗り換わらないよう、単一列のインデックスを先に明示しておく
    op.create_index("ix_tags_user_id", "tags", ["user_id"])
    op.create_index("ix_tasks_user_id", "tasks", ["user_id"])
    op.create_index("ix_tasks_parent_task_id", "tasks", ["parent_task_id"])
    op.create_index("ix_task_tags_tag_id", "task_tags", ["tag_id"])
    op.create_index("ix_work_logs_task_id", "work_logs", ["task_id"])
    op.create_index("ix_reports_user_id", "reports", ["user_id"])
    op.create_index("ix_report_headings_user_id", "report_headings", ["user_id"])

    op.create_index("uq_tags_user_id_tag_name", "tags", ["user_id", "tag_name"], unique=True)
    op.create_index("uq_reports_user_id_report_date", "reports", ["user_id", "report_date"], unique=True)
    # 組み込みの見出しは利用者ごとに1つずつ。custom は式が NULL になるので重複の判定から外れる。
    # user_id を先頭にすると外部キーの確認が漏れる（MySQL 9.7.1 で再現）
    op.execute(
        "CREATE UNIQUE INDEX uq_report_headings_builtin_kind ON report_headings "
        "((CASE WHEN heading_kind <> 'custom' THEN heading_kind END), user_id)"
    )

    op.create_index("ix_tasks_user_id_completed_at", "tasks", ["user_id", "completed_at"])  # 日報・ダッシュボード
    op.create_index("ix_tasks_user_id_due_date", "tasks", ["user_id", "due_date"])  # カンバンの列分け
    op.create_index("ix_tasks_repeat_group_id", "tasks", ["repeat_group_id"])  # 習慣の記録をたどる


def downgrade() -> None:
    op.drop_table("report_headings")
    op.drop_table("reports")
    op.drop_table("work_logs")
    op.drop_table("task_tags")
    op.drop_table("tasks")
    op.drop_table("tags")
    op.drop_table("reminders")
    op.drop_table("users")
