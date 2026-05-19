# Claude as PR Reviewer — Setup & Plugin Guide

A complete guide to setting up Claude Code as an automated security-focused PR reviewer, managing plugins, and running local security reviews.

---

## Table of Contents

1. [Prerequisites](#1-prerequisites)
2. [Installing Claude Code](#2-installing-claude-code)
3. [Installing Plugins Locally](#3-installing-plugins-locally)
4. [Setting Up Claude as a PR Reviewer](#4-setting-up-claude-as-a-pr-reviewer)
5. [How the GitHub Actions Workflow Works](#5-how-the-github-actions-workflow-works)
6. [Running Reviews Locally](#6-running-reviews-locally)
7. [Plugin Reference](#7-plugin-reference)
8. [Project File Structure](#8-project-file-structure)

---

## 1. Prerequisites

Before you start, make sure you have the following:

- **Node.js** 18+ installed
- **Git** and a GitHub repository
- A **Claude.ai** account (Pro, Team, or Enterprise)
- `CLAUDE_CODE_OAUTH_TOKEN` — generated from your Claude account settings

---

## 2. Installing Claude Code

Install Claude Code globally via npm:

```bash
npm install -g @anthropic-ai/claude-code
```

Verify the installation:

```bash
claude --version
```

Log in with your OAuth token:

```bash
claude auth login
```

---

## 3. Installing Plugins Locally

Claude Code supports two plugin scopes: **user** (global across all projects) and **project** (scoped to one repository).

### Install plugins at project scope

Navigate to your project root, then run:

```bash
cd /your-project

claude plugin install security-guidance --scope project
claude plugin install code-review --scope project
```

This creates or updates `.claude/settings.json` in your project:

```json
{
  "enabledPlugins": {
    "security-guidance@claude-plugins-official": true,
    "code-review@claude-plugins-official": true
  }
}
```

Commit this file so your entire team shares the same plugins automatically:

```bash
git add .claude/settings.json
git commit -m "chore: add Claude security and code-review plugins"
git push
```

> **Note:** Team members still need Claude Code installed locally. The settings file activates the plugins automatically when they open the project.

### Install plugins at user scope (global)

```bash
claude plugin install security-guidance
claude plugin install code-review
```

User-scoped plugins live in `~/.claude/plugins/` and are available across all your projects.

### Useful plugin commands

```bash
# List installed plugins
claude plugin list

# Update a plugin
claude plugin update security-guidance

# Disable without uninstalling
claude plugin disable security-guidance --scope project

# Uninstall
claude plugin uninstall security-guidance --scope project
```

---

## 4. Setting Up Claude as a PR Reviewer

### Step 1 — Add the OAuth token to GitHub Secrets

Go to your repository on GitHub:

```
GitHub Repo → Settings → Secrets and variables → Actions → New repository secret
```

Add the secret:

- **Name:** `CLAUDE_CODE_OAUTH_TOKEN`
- **Value:** your token from Claude account settings

### Step 2 — Create the workflow file

Create the file `.github/workflows/claude-review.yml` in your repository:

```yaml
name: Claude Code Review
on:
  pull_request:
    types: [opened, synchronize, ready_for_review]
  issue_comment:
    types: [created]
jobs:
  review:
    runs-on: ubuntu-latest
    if: |
      github.event_name == 'pull_request' ||
      (github.event_name == 'issue_comment' && 
       contains(github.event.comment.body, '@claude') &&
       github.event.comment.user.type != 'Bot')
    permissions:
      contents: read
      pull-requests: write
      issues: write
      id-token: write
    steps:
      - uses: actions/checkout@v5
        with:
          fetch-depth: 0
      - uses: anthropics/claude-code-action@v1
        with:
          claude_code_oauth_token: ${{ secrets.CLAUDE_CODE_OAUTH_TOKEN }}
          show_full_output: true
          claude_args: "--allowedTools Bash,Read,Write,Edit"
          prompt: |
            You are a security-focused code reviewer for PR #${{ github.event.pull_request.number }} in ${{ github.repository }}.

            Start by running:
            - gh pr diff ${{ github.event.pull_request.number }}
            - gh pr view ${{ github.event.pull_request.number }}
            - Read CLAUDE.md for project conventions and rules.

            Then run in order:
            1. /code-review
            2. /security-review

            Structure your final summary comment as follows:

            ## Code Review — PR #${{ github.event.pull_request.number }}

            ### 📋 General Review (`/code-review`)
            - Summary of code quality, bugs, conventions from CLAUDE.md

            ### 🔒 Security Review (`/security-review`)
            - List each finding with: severity, file:line, description, recommendation
            - If none found: "✅ No security issues detected."

            ### Verdict
            - ✅ Approved — no issues found
            - ⚠️ Needs changes — list blocking issues

            Post inline comments on specific lines where issues are found.
            Always post the summary using:
            gh pr comment ${{ github.event.pull_request.number }} --body "..."
```

### Step 3 — Commit and push

```bash
git add .github/workflows/claude-review.yml
git commit -m "ci: add Claude automated PR review workflow"
git push
```

From this point on, every new PR will automatically trigger Claude to run both `/code-review` and `/security-review`.

---

## 5. How the GitHub Actions Workflow Works

### Triggers

| Event | When it fires |
|---|---|
| `pull_request: opened` | A new PR is created |
| `pull_request: synchronize` | New commits are pushed to a PR |
| `pull_request: ready_for_review` | PR is moved out of draft |
| `issue_comment: created` | Someone comments `@claude` on a PR |

### What Claude does on each run

1. Checks out the repository with full git history (`fetch-depth: 0`)
2. Reads the PR diff via `gh pr diff`
3. Reads `CLAUDE.md` for project-specific conventions
4. Runs `/code-review` — general quality, bugs, convention violations
5. Runs `/security-review` — security vulnerabilities with severity scoring
6. Posts inline comments on specific lines where issues are found
7. Posts a structured summary comment on the PR

### Triggering a review manually

Any team member can re-trigger a review by commenting on the PR:

```
@claude please review this PR
@claude check only the authentication changes
@claude focus on security
```

---

## 6. Running Reviews Locally

You can run the same review commands directly in Claude Code inside your terminal.

### Security review on current branch

```bash
/security-review
```

### Full code review

```bash
/code-review
```

### Focus on specific areas

```bash
/code-review --focus security
/code-review --focus performance
```

### Review a specific file

```bash
Review src/routes/auth.ts for security vulnerabilities
```

### How `security-guidance` works locally

The `security-guidance` plugin runs automatically as a **pre-tool hook** — you don't need to call it manually. Every time Claude writes or edits a file, it intercepts the operation and scans for dangerous patterns before the change is applied.

Patterns it detects automatically:

| Pattern | Vulnerability |
|---|---|
| `child_process.exec()` with user input | Command injection |
| `eval()` / `new Function()` | Remote code execution |
| `innerHTML` / `dangerouslySetInnerHTML` | XSS |
| `os.system()` | Command injection |
| `pickle.loads()` | Deserialization attack |
| GitHub Actions `${{ }}` in run steps | Workflow injection |

---

## 7. Plugin Reference

### `security-guidance`

- **Source:** https://claude.com/plugins/security-guidance
- **Made by:** Anthropic (verified)
- **Type:** Pre-tool hook (automatic, no command needed)
- **Scope:** Intercepts Write, Edit, MultiEdit operations
- **What it does:** Warns about dangerous code patterns before files are saved. Warnings are session-scoped — each warning appears only once per session.

### `code-review`

- **Source:** https://claude.com/plugins/code-review
- **Made by:** Anthropic (verified)
- **Type:** Slash command (`/code-review`, `/security-review`)
- **What it does:** Runs 5 parallel specialized agents:
  - CLAUDE.md compliance checker
  - Bug detector
  - Git history context analyzer
  - Previous PR comment reviewer
  - Code comment verifier
- Each finding is scored 0–100. Only findings above the confidence threshold (default: 80) are reported, reducing false positives.

---

## 8. Project File Structure

After full setup, your project should contain these Claude-related files:

```
your-project/
├── .claude/
│   └── settings.json          # Enabled plugins (commit this)
├── .github/
│   └── workflows/
│       └── claude-review.yml  # PR review automation (commit this)
└── CLAUDE.md                  # Project conventions for Claude (commit this)
```

### Example `CLAUDE.md`

Claude reads this file at the start of every session to understand your project conventions:

```markdown
# Project Guide for Claude

## Scope
- Work only within this repository
- Never delete files outside ./tmp or ./build without confirmation

## Stack
- Runtime: Node.js 20, TypeScript
- Framework: Fastify
- Database: PostgreSQL via Prisma

## Common Commands
- Start: `npm run dev`
- Test: `npm run test`
- Build: `npm run build`

## Code Style
- Use Zod for all input validation
- All routes must have JSON Schema definitions
- No raw SQL — use Prisma only

## Security Rules
- Never use exec() or eval() with user input
- All endpoints must have rate limiting via @fastify/rate-limit
- Secrets must come from environment variables only
```

The more detail you add to `CLAUDE.md`, the more accurate and project-specific the reviews will be.