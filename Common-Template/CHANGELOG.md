# Changelog

All notable commit-by-commit progressions for this project are documented in this file (most recent first).

---

## [c165d5b] - 2026-12-29 15:36:32 IST

- **Progression**: `df10656` --> `adfebb1` --> `c165d5b`
- **Old Commit Hash**: `df10656` (changelog commit: `adfebb1`)
- **New Commit Hash**: `c165d5b`
- **Timestamp (IST)**: `2026-12-29 15:36:32 IST`
- **Commit Message**: `feat(resumenest): implement Expo app, FastAPI backend, and Supabase schema`

### Progression Summary
Implemented the full Resumenest mobile app in Source-Code/ using React Native, Expo SDK 58, and TypeScript (Prompts 1-25).
Added design tokens, SVG/PNG brand assets, splash, onboarding, Supabase Auth, bottom tabs, timeline/CRUD screens, honest explanation builder, interview practice, export, and settings.
Added the Python FastAPI REST backend (backend/), unit tests, Supabase PostgreSQL schema with RLS (supabase/migrations/0001_initial_schema.sql), and Expo EAS build config (eas.json).
Included .agents/skills.json for Antigravity discovery; TypeScript check, Android Metro bundle export, Python syntax, JSON configs, and secret scan all passed.

### Keylogger Report
The newest log setup/keylogger/Windows/logs/2026-12-29__15-00-00.log (2 bytes) was locked by another process during inspection.
The latest readable log 2026-12-29__14-45-13.log (970 bytes) records Git/VS Code terminal setup, copying from Google Docs, and creating a new GitHub repository in Chrome.
It matches the session setup leading into building and committing the Resumenest project (no personal emails or credentials copied into this report).
Note: the keylog covers local setup prior to the agent-generated mobile, backend, and Supabase files.

---

## [df10656] - 2026-12-29 15:04:53 IST

- **Progression**: `0bc95d4` --> `df10656`
- **Old Commit Hash**: `0bc95d4`
- **New Commit Hash**: `df10656`
- **Timestamp (IST)**: `2026-12-29 15:04:53 IST`
- **Commit Message**: `chore(agents): add audit step and Antigravity skills.json config`

### Progression Summary
Updated setup/.agents/skills/commit-progression-changelog-builder/SKILL.md in place without duplicating the skill.
Added a read-only Step 1 audit workflow verifying required files, repo structure, dev tools, and Git status before committing.
Added explicit Safety Rules and portability notes for Antigravity, OpenCode, and cross-project reuse.
Only SKILL.md was staged and committed in this checkpoint; .agents/skills.json remains untracked in the working tree.

### Keylogger Report
The newest file setup/keylogger/Windows/logs/2026-12-29__15-00-00.log (2 bytes) was locked by another process during inspection.
The latest readable log 2026-12-29__14-45-13.log (90 bytes) captures switching between VS Code (Common-Template) and Google Docs (agent-setup).
It also shows copying reference text and typing /com in VS Code, matching the Antigravity commit-skill setup activity.
No secrets or unrelated code edits appeared in the readable log, and only SKILL.md was committed here.

---

## [a2b4a70] - 2026-12-10 23:51:22 IST

- **Progression**: `a46535e` --> `57bde24` --> `a2b4a70`
- **Old Commit Hash**: `a46535e`
- **New Commit Hash**: `a2b4a70`
- **Timestamp (IST)**: `2026-12-10 23:51:22 IST`
- **Commit Message**: `chore(template): single-copy agent layout and 5-step build prompt`

### Progression Summary
Removed the duplicate root .agents/, keylogger/ and .opencode/commands copies so setup/ is the single home for the agent.
Added a root opencode.json that registers the nested skill, loads setup/AGENTS.md and defines /commit from setup/COMMIT_COMMAND.md.
Renamed the app folder SRC/ to Source-Code/ and rewrote PROMPT.md as a five-step build plan with commit checkpoints, screenshots, APK and AAB output.
Deleted the 53.63 MB apk/app-release.apk artifact and repointed setup docs, SKILL.md and update_changelog.py to setup/ paths.

### Keylogger Report
setup/keylogger/Windows/logs/2026-12-10__22-20-26.log (6.8 KB) covers this session in VS Code on application-02.
It records the OpenCode chat asking which files matter, the request to stop duplicating the agent, and the SRC to Source-Code rename.
It also shows edits to PROMPT.md, README.md and COMMIT_COMMAND.md, plus typing /commit.
A newer log, 2026-12-10__23-00-00.log, is empty, and no root keylogger/ logs exist because that folder was removed.

---

## [a46535e] - 2026-12-10 22:34:40 IST

- **Progression**: `None (Initial Commit)` --> `a46535e`
- **Old Commit Hash**: `None (Initial Commit)`
- **New Commit Hash**: `a46535e`
- **Timestamp (IST)**: `2026-12-10 22:34:40 IST`
- **Commit Message**: `first commit on the opencode`

### Progression Summary
Added the commit-progression-changelog-builder skill and the /commit slash command.
Documented the mandatory two-commit changelog workflow in AGENTS.md and PROMPT.md.
Promoted the keylogger to keylogger/ with logs/.gitkeep tracked and binaries/logs ignored.
Captured the initial project template (docs, assets, APK) in the repository's first commit.

### Keylogger Report
keylogger/Windows/logs/ contains only .gitkeep; no promoted-keylogger .log exists for this session.
The active keylogger is klog_main.exe (pid 11636) running from setup/keylogger/Windows/, writing to setup logs.
Its newest log, 2026-12-10__22-20-26.log, records the VS Code edits and git add/commit typing behind this commit.
No root-path keylog matched this commit; start the promoted keylogger/Windows copy to populate that folder.

---
