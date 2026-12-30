---
name: commit-progression-changelog-builder
description: >-
  Audits the repository template, required agent files, development tools, and Git status
  before preparing a baseline commit, then runs the two-commit progression workflow:
  prompts for confirmation and a commit message, commits staged changes, prepends a
  3-4 line Progression Summary and 3-4 line Keylogger Report to CHANGELOG.md, creates a
  separate docs(changelog) commit, and pushes both commits to origin. Use when the user
  invokes this skill, asks for /commit, wants a template/Git pre-commit audit, or wants
  to commit staged changes with a progression changelog entry.
---

# Commit Progression Changelog Builder

Portable project-template skill combining a read-only template/Git audit with a two-commit Git progression workflow:
1. **Audit & baseline check (read-only)**: Verifies required template/agent files, checks development tools, inspects Git status, displays a full PASS / MISSING report, and asks `"Commit these files?"` before any change.
2. **Primary commit (`<new_commit>`)**: Commits the user's staged changes with their chosen commit message.
3. **Automatic changelog commit (`<new_changelog_commit>`)**: Prepends a 3–4 line Progression Summary and a 3–4 line Keylogger Report to `CHANGELOG.md` and commits it separately.
4. **Push to remote**: Pushes both commits to the configured Git remote (`origin`).

Commit chain across runs:
`<old_commit_a> --> <old_changelog_commit_a> --> <new_commit> --> <new_changelog_commit>`

---

## Safety Rules

- **Never automatically stage or commit files.** Only run `git add` for `CHANGELOG.md` in Step 7 (after the user has approved and the primary commit succeeds).
- **Never execute destructive Git commands** (e.g., `git push --force`, `git reset --hard`, `git clean -fd`, history rewrites).
- **Never expose or commit API keys, credentials, secrets, or `android/local.properties`.** Redact any sensitive values if encountered in diffs or logs.
- **Report missing files and errors accurately.** Never fabricate tool output, screenshots, keylogger logs, or commit hashes.
- **Wait for explicit user confirmation** before staging, committing, or pushing anything.

---

## Step-by-Step Workflow

### Step 1: Audit the Template and Prepare a Baseline Commit (Read-Only)
Before staging, committing, or modifying any file, perform a read-only audit and report the results.

1. **Verify exact required files** (report `PASS` if present, `MISSING` if absent):
   - `setup/.agents/skills/commit-progression-changelog-builder/SKILL.md`
   - `setup/AGENTS.md`
   - `setup/COMMIT_COMMAND.md`
   - `opencode.json`
   - `setup/keylogger/Windows/logs/.gitkeep`
2. **Inspect repository structure** (files only under `Source-Code/`, `apk/`, `assets/`, and `setup/`, excluding build noise: `.dart_tool/`, `build/`, `.idea/`, `*.iml`, `android/local.properties`).
3. **Check development tools status** (mark `PASS` or `MISSING`; note if a tool check times out or is unsupported on the OS):
   - `git`, `python`, `flutter`, `adb`, and `opencode` (or Antigravity skill discovery via `.agents/skills.json`)
   - On Windows, optionally note keylogger status by inspecting `setup/keylogger/Windows/check.ps1` (on non-Windows, report as unsupported).
4. **Audit Git status** (read-only):
   - Current branch: `git branch --show-current`
   - Remote origin: `git remote -v`
   - Staged files: `git diff --cached --name-only`
   - Unstaged modifications: `git diff --name-only`
   - Untracked files: `git ls-files --others --exclude-standard`
   - Uncommitted summary: `git status --short --branch`
5. **Display the complete audit report** covering:
   - **Repository Structure**
   - **Development Tools Status**
   - **Agent Configuration Status**
   - **Git Status** (branch, remote origin, staged, unstaged, untracked, uncommitted)
   - **PASS / MISSING Summary**
   - **Issues Requiring Attention**
6. **Ask and stop**:
   > `"Commit these files?"`
   Wait for the user's explicit confirmation before proceeding. Do not modify, stage, commit, or push any file during this step.

### Step 2: Pre-Flight Gate Check (Staged Files)
After the user confirms they want to commit, verify staged files:
```bash
git diff --cached --name-only
```
If nothing is staged, **stop immediately** and ask the user to stage files with `git add` first. Do not stage files automatically unless explicitly instructed.

### Step 3: Resolve Previous Hashes & Analyze Changes
1. Resolve `<old_commit_a>` and `<old_changelog_commit_a>` from `HEAD` (and `HEAD~1` if `HEAD` is a `docs(changelog):` commit).
2. Inspect `git diff --cached --stat` and `git diff --cached` (never print secret values if present).
3. Inspect the newest `.log` file in `setup/keylogger/Windows/logs/` (reconstructing backspaces and line breaks) and compare it against the staged changes. If no `.log` file exists or the directory is empty, state that accurately.

### Step 4: Prompt for Commit Message (Required)
List the staged files briefly and ask:
*"What commit message would you like to use for this commit?"*
Wait for the user's reply before committing.

### Step 5: Create Primary Commit (`<new_commit>`)
1. Ensure `CHANGELOG.md` is unstaged (`git reset HEAD CHANGELOG.md`) so it stays in its own commit.
2. Commit staged files: `git commit -m "<user_commit_message>"`
3. Capture `NEW_HASH` (`git rev-parse --short=7 HEAD`) and current IST timestamp (`YYYY-MM-DD HH:MM:SS IST`).

### Step 6: Prepend Progression Section to `CHANGELOG.md`
Prepend immediately below the `---` divider under `# Changelog`:

```markdown
## [<new_commit>] - <YYYY-MM-DD HH:MM:SS IST>

- **Progression**: `<old_commit_a>` --> `<new_commit>`
- **Old Commit Hash**: `<old_commit_a>`
- **New Commit Hash**: `<new_commit>`
- **Timestamp (IST)**: `<YYYY-MM-DD HH:MM:SS IST>`
- **Commit Message**: `<user_commit_message>`

### Progression Summary
<3 to 4 simple, plain-English lines summarizing what changed.>

### Keylogger Report
<3 to 4 simple, plain-English lines comparing the latest .log file in setup/keylogger/Windows/logs/ with the commit.>

---
```

*(If a prior changelog commit `<old_changelog_commit_a>` exists, format Progression as `` `<old_commit_a>` --> `<old_changelog_commit_a>` --> `<new_commit>` ``.)*

You can also run the bundled helper script [scripts/update_changelog.py](./scripts/update_changelog.py):
```bash
python setup/.agents/skills/commit-progression-changelog-builder/scripts/update_changelog.py \
  --changelog CHANGELOG.md \
  --from-git \
  --summary "<3-4 line summary>" \
  --keylog-comparison "<3-4 line keylogger report>" \
  --auto-commit \
  --auto-push
```
*(When using a non-default log location, pass `--keylog-dir <path>` or `--no-keylog` if unsupported on the current OS.)*

### Step 7: Create Separate Changelog Commit (`<new_changelog_commit>`)
```bash
git add CHANGELOG.md
git commit -m "docs(changelog): record progression for <new_commit>"
```
*(Skip Steps 7–8 if Step 6 already executed `--auto-commit` and `--auto-push`.)*

### Step 8: Push to Remote
```bash
git push -u origin HEAD
```
Report the new commit hash, changelog commit hash, push status, and added `CHANGELOG.md` section to the user.

---

## Portability & Invocation Notes

- **Antigravity**: Register the parent `setup/.agents/skills` folder via root `.agents/skills.json` (`"entries": [{ "path": "setup/.agents/skills" }]`). This exposes the skill without duplicating files as `/commit-progression-changelog-builder` (and allows automatic activation for `/commit` prompts and commit-audit requests).
- **OpenCode**: `opencode.json` points `skills` to `./setup/.agents/skills` and maps `/commit` via `setup/COMMIT_COMMAND.md`.
- **Cross-project reuse**: Copy `setup/.agents/skills/commit-progression-changelog-builder/` and `.agents/skills.json` into another repository, or reference this skill's parent directory from global `~/.gemini/config/skills.json`.
