#!/usr/bin/env python3
import json
import subprocess
import sys

DIALECTS = {
    "cursor": "followup",
    "grok": "followup",
    "claude": "block",
    "codex": "block",
}


def run(command):
    try:
        completed = subprocess.run(command, capture_output=True, text=True)
    except FileNotFoundError as error:
        return 1, str(error)
    output = f"{completed.stdout}{completed.stderr}"
    return completed.returncode, output


dialect = sys.argv[1] if len(sys.argv) > 1 else "cursor"
if dialect not in DIALECTS:
    print(f"Unknown hook dialect: {dialect}", file=sys.stderr)
    sys.exit(1)

checks = [
    (["pnpm", "exec", "biome", "check"], "biome check"),
    (["pnpm", "lint:ast-grep"], "ast-grep scan"),
    (["pnpm", "lint:deps"], "dependency-cruiser"),
    (["pnpm", "typecheck"], "typecheck"),
    (["pnpm", "test:unit", "--coverage"], "unit tests"),
    (["pnpm", "rulesync:check"], "rulesync check"),
]

sections = []
for command, label in checks:
    status, output = run(command)
    if status != 0:
        sections.append(f"--- {label} ---\n{output}")

if not sections:
    print("{}")
    sys.exit(0)

message = (
    "Architecture checks failed. Fix the reported issues. "
    "Do not run biome check --write.\n\n" + "\n".join(sections)
)
if DIALECTS[dialect] == "followup":
    payload = {"followup_message": message}
else:
    payload = {"decision": "block", "reason": message}
print(json.dumps(payload))
sys.exit(0)
