"""Keeps the direction of the imports: a module knows only the ones it is built on."""

import ast
from graphlib import TopologicalSorter
from pathlib import Path

APP_DIR = Path(__file__).resolve().parents[1] / "app"
MODULES_DIR = APP_DIR / "modules"

ALLOWED_IMPORTS = {
    "health": set(),
    "auth": set(),
    "executions": {"auth"},
    "resumes": {"auth", "executions"},
    "jobs": {"auth"},
    "matching": {"auth", "executions", "resumes", "jobs"},
    "ats": {"resumes"},
    "demo": {"auth", "executions", "resumes", "jobs", "matching"},
}


def imported_names(file: Path) -> set[str]:
    """Includes the imports made inside functions, which also hide a cycle."""
    names = set()
    for node in ast.walk(ast.parse(file.read_text(encoding="utf-8"))):
        if isinstance(node, ast.Import):
            names.update(alias.name for alias in node.names)
        elif isinstance(node, ast.ImportFrom):
            assert node.level == 0, f"{file} has a relative import, which this check cannot follow"
            names.update(f"{node.module}.{alias.name}" for alias in node.names)
    return names


def modules_imported_by(package: Path) -> set[str]:
    modules = set()
    for file in package.rglob("*.py"):
        for name in imported_names(file):
            if name.startswith("app.modules."):
                modules.add(name.split(".")[2])
    return modules


def test_each_module_imports_only_the_ones_it_is_built_on() -> None:
    packages = [path.parent for path in MODULES_DIR.glob("*/__init__.py")]
    assert {package.name for package in packages} == set(ALLOWED_IMPORTS)

    forbidden = {}
    for package in packages:
        extra = modules_imported_by(package) - ALLOWED_IMPORTS[package.name] - {package.name}
        if extra:
            forbidden[package.name] = extra
    assert forbidden == {}


def test_allowed_imports_have_no_cycle() -> None:
    # Raises CycleError when two modules end up depending on each other.
    TopologicalSorter(ALLOWED_IMPORTS).prepare()


def test_code_below_the_modules_does_not_import_them() -> None:
    for name in ("shared", "core", "integrations", "agents"):
        assert modules_imported_by(APP_DIR / name) == set(), name
