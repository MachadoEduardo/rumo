from collections.abc import Iterable
from enum import StrEnum

from sqlalchemy import CheckConstraint


def sql_values(values: Iterable[StrEnum]) -> str:
    return ", ".join(f"'{value.value}'" for value in values)


def values_check(table: str, column: str, values: Iterable[StrEnum]) -> CheckConstraint:
    """Restricts a text column to the values of an enum. NULL still passes."""
    return CheckConstraint(f"{column} IN ({sql_values(values)})", name=f"ck_{table}_{column}")
