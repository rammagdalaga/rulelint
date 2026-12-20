"""Run from any directory after installing dependencies."""

import os
import subprocess
from pathlib import Path

root = Path(__file__).resolve().parents[2]
npm = "npm.cmd" if os.name == "nt" else "npm"

for command in (
    ["ruff", "check", "."],
    ["ruff", "format", "--check", "."],
    ["mypy", "app", "tests"],
    ["python", "-m", "pytest", "-q"],
):
    subprocess.run(["uv", "run", "--locked", *command], cwd=root / "backend", check=True)

for task in ("format", "check", "test", "build", "browser"):
    subprocess.run([npm, "run", task], cwd=root / "extension", check=True)
