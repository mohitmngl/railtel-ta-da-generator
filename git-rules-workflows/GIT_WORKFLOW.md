# Git Rules & Workflows Reference

## Overview

This document defines the git workflow, branching strategy, and rules for the RailTel TA/DA Management System project. All contributors must follow these guidelines to maintain a clean, organized, and professional codebase.

---

## Table of Contents

1. [Branching Strategy](#branching-strategy)
2. [Branch Naming Convention](#branch-naming-convention)
3. [Workflow Rules](#workflow-rules)
4. [Commit Message Format](#commit-message-format)
5. [Changelog Process](#changelog-process)
6. [Pull Request Process](#pull-request-process)
7. [GitHub Setup Instructions](#github-setup-instructions)
8. [Common Commands](#common-commands)

---

## Branching Strategy

### Branch Structure

```
main (production-ready)
├── branch-1-report-generation (feature branch)
├── branch-2-preview-feature (future)
├── branch-3-authentication (future)
└── ...
```

### Branch Types

1. **main** - Production-ready code
   - Always deployable
   - Never commit directly
   - Only merged from feature branches after thorough testing
   - Protected branch (no force pushes)

2. **branch-{n}-{feature-name}** - Feature branches
   - One branch per major feature or phase
   - Named sequentially: branch-1, branch-2, branch-3, etc.
   - Feature name should be descriptive: report-generation, preview-feature, authentication
   - Created from main
   - Merged back to main only when explicitly marked complete by user

3. **hotfix-{description}** - Emergency fixes (if needed)
   - For critical production bugs
   - Created from main
   - Merged back to main and current feature branch

---

## Branch Naming Convention

### Format
```
branch-{number}-{feature-name}
```

### Rules
- Number is sequential: 1, 2, 3, 4, etc.
- Feature name is lowercase with hyphens
- Be descriptive but concise
- Examples:
  - ✅ `branch-1-report-generation`
  - ✅ `branch-2-preview-feature`
  - ✅ `branch-3-authentication`
  - ✅ `branch-4-batch-export`
  - ❌ `branch-1` (too vague)
  - ❌ `branch-report-generation` (missing number)
  - ❌ `feature/report` (wrong format)

---

## Workflow Rules

### 1. Never Commit Directly to main
- All changes must go through feature branches
- main is always production-ready
- No exceptions

### 2. Create Feature Branch for Each Major Feature
- One feature = one branch
- Keep branches focused and small
- If a feature is too large, split it into multiple branches

### 3. Test Thoroughly Before Marking Branch Complete
- Run all tests
- Verify in browser
- Check console for errors
- Test on different screen sizes (if applicable)
- Ensure no broken functionality

### 4. Create Changelog Only When Branch is Explicitly Marked Complete
- User must say "branch is finished" or "mark branch complete"
- Changelog location: `changelog-summary/branch-{n}-{name}.md`
- Changelog includes:
  - Process changes
  - Fundamental changes
  - Technical changes
  - Files modified
  - Testing performed

### 5. Keep main Branch Clean and Deployable
- Only merge tested, working code
- No experimental features
- No debug code
- No console.log statements

### 6. No Force Pushes
- Preserve full history
- Use `git revert` instead of `git reset --hard`
- If you must rewrite history, inform the team

### 7. Regular Commits
- Commit early and often
- Each commit should be a logical unit of work
- Don't commit half-baked code

### 8. Pull Before Push
- Always `git pull origin branch-name` before pushing
- Resolve conflicts locally
- Test after merging

---

## Commit Message Format

### Standard Format
```
type: short description (50 chars max)

optional longer description (72 chars per line)

Co-Authored-By: Mario Agent <agents-noreply@mario-agent.local>
```

### Commit Types

- **feat:** New feature
  - Example: `feat: add preview feature to reports page`

- **fix:** Bug fix
  - Example: `fix: resolve DA calculation for pay level 5`

- **refactor:** Code refactoring (no feature changes)
  - Example: `refactor: restructure report generation endpoints`

- **docs:** Documentation changes
  - Example: `docs: update README with new features`

- **style:** Code style changes (formatting, semicolons, etc.)
  - Example: `style: format CSS with consistent spacing`

- **test:** Adding or updating tests
  - Example: `test: add preview button verification tests`

- **chore:** Maintenance tasks (dependencies, build, etc.)
  - Example: `chore: upgrade React to version 19`

### Rules
- First line: 50 characters max
- Use imperative mood: "add" not "added" or "adds"
- Capitalize first letter
- No period at end
- Reference issue numbers if applicable: `feat: add login (#123)`

---

## Changelog Process

### When to Create Changelog
- ONLY when user explicitly says: "branch is finished", "mark branch complete", or similar
- Do NOT create changelog for every commit
- Changelog is created AFTER all commits are done for that branch

### Changelog Location
```
changelog-summary/branch-{n}-{feature-name}.md
```

### Changelog Format
```markdown
# Branch {n}: {Feature Name}

## Summary
Brief description of what this branch accomplished.

## Process Changes
- Changes to workflow, user experience, or business logic
- Example: "Added preview feature to reduce download clicks"

## Fundamental Changes
- Major architectural or design changes
- Example: "Refactored report generation to use template-driven approach"

## Technical Changes
- Code-level changes, library additions, API changes
- Example: "Added xlsx and mammoth dependencies for client-side parsing"

## Files Modified
- `src/screens/Reports.jsx` - Added preview modal and handler
- `src/App.css` - Added modal styles
- `server/index.js` - Added conditional Content-Disposition headers

## Testing Performed
- Browser verification with Playwright
- Manual testing of all preview buttons
- Verified download still works
- Checked console for errors

## Status
- ✅ Complete and tested
- Ready for merge to main

## Date
{Date}
```

---

## Pull Request Process

### When Creating a PR
1. Ensure all tests pass
2. Update CHANGELOG.md (if applicable)
3. Create PR with clear title and description
4. Link to related issues
5. Request review from team members
6. Address review comments
7. Merge only after approval

### PR Title Format
```
branch-{n}: {Feature Name}
```

### PR Description Template
```markdown
## Summary
{1-3 bullet points describing the changes}

## Changes
- {Change 1}
- {Change 2}
- {Change 3}

## Testing
- {Test 1}
- {Test 2}

## Screenshots (if applicable)
{Add screenshots}

## Checklist
- [ ] Code follows style guidelines
- [ ] Self-reviewed changes
- [ ] Added tests (if applicable)
- [ ] Updated documentation
- [ ] No console errors
- [ ] Tested in browser
```

---

## GitHub Setup Instructions

### Step 1: Create GitHub Repository
1. Go to https://github.com/new
2. Repository name: `railtel-tada`
3. Description: "RailTel TA/DA Management System"
4. Set to Private (unless you want it public)
5. Do NOT initialize with README, .gitignore, or license (we already have these)
6. Click "Create repository"

### Step 2: Link Local Repo to GitHub
```bash
cd "C:\Users\aryan\OneDrive\Desktop\Mario Railtel TADA"
git remote add origin https://github.com/{your-username}/railtel-tada.git
git branch -M main
git push -u origin main
git push -u origin branch-1-report-generation
```

### Step 3: Verify on GitHub
1. Go to https://github.com/{your-username}/railtel-tada
2. You should see both branches: main and branch-1-report-generation
3. main should be empty (or have minimal files if you chose to push it)
4. branch-1-report-generation should have all the code

### Step 4: Set Up Branch Protection (Optional but Recommended)
1. Go to repository Settings → Branches
2. Add rule for "main" branch:
   - Require pull request before merging
   - Require status checks to pass
   - Require branches to be up to date
   - Do not allow bypassing the above settings

### Step 5: Future Workflow
When you want to start a new feature:
```bash
# Create new branch from main
git checkout main
git pull origin main
git checkout -b branch-2-new-feature

# Work on feature...
# Commit changes...

# When branch is complete and tested:
# 1. Create changelog in changelog-summary/
# 2. Push to GitHub
git push origin branch-2-new-feature

# 3. Create Pull Request on GitHub
# 4. After review and approval, merge to main
```

---

## Common Commands

### Daily Workflow
```bash
# Start working on feature
git checkout branch-1-report-generation
git pull origin branch-1-report-generation

# Make changes...
git add .
git commit -m "feat: add preview button to report cards"

# Push changes
git push origin branch-1-report-generation
```

### Create New Branch
```bash
# Switch to main
git checkout main

# Pull latest changes
git pull origin main

# Create new feature branch
git checkout -b branch-2-new-feature

# Start working...
```

### Merge Feature to Main (when branch is complete)
```bash
# Switch to main
git checkout main

# Pull latest
git pull origin main

# Merge feature branch
git merge branch-1-report-generation

# Push to GitHub
git push origin main

# Delete feature branch (optional)
git branch -d branch-1-report-generation
git push origin --delete branch-1-report-generation
```

### Check Status
```bash
# Current branch
git branch

# All branches (local and remote)
git branch -a

# Recent commits
git log --oneline -10

# Uncommitted changes
git status

# Staged changes
git diff --staged
```

### Undo Changes (Use Carefully!)
```bash
# Undo changes in working directory (before staging)
git checkout -- file.txt

# Undo staged changes (before commit)
git reset HEAD file.txt
git checkout -- file.txt

# Undo last commit (keep changes)
git reset --soft HEAD~1

# Undo last commit (discard changes) - DANGEROUS!
git reset --hard HEAD~1
```

### View History
```bash
# One-line log
git log --oneline

# Detailed log
git log --oneline --all --graph --decorate

# Last 5 commits
git log -5

# Changes in specific commit
git show {commit-hash}
```

---

## Best Practices

### Do's ✅
- Commit early and often
- Write meaningful commit messages
- Create feature branches for each feature
- Test before committing
- Pull before push
- Review your changes before committing (`git diff`)
- Use `.gitignore` to exclude unnecessary files
- Keep commits atomic (one feature/fix per commit)
- Communicate with team about branch status

### Don'ts ❌
- Don't commit directly to main
- Don't force push to shared branches
- Don't commit secrets or credentials
- Don't commit large binary files (use Git LFS if needed)
- Don't commit node_modules, dist, or build artifacts
- Don't commit debug code or console.log
- Don't rewrite history on shared branches
- Don't create huge, unfocused branches
- Don't push broken code

---

## Troubleshooting

### "Permission denied (publickey)" Error
- You need to set up SSH keys or use HTTPS with GitHub CLI
- Follow GitHub's guide: https://docs.github.com/en/authentication

### Merge Conflicts
```bash
# See which files have conflicts
git status

# Open conflicting files and resolve manually
# Look for <<<<<<< HEAD and >>>>>>> markers

# After resolving
git add .
git commit -m "fix: resolve merge conflicts in Reports.jsx"
```

### Accidentally Committed to Main
```bash
# Create a new branch from main
git branch backup-main

# Reset main to previous commit
git checkout main
git reset --hard HEAD~1

# Switch back to feature branch
git checkout branch-1-report-generation
```

### Need to Update Branch with Latest Main
```bash
git checkout branch-1-report-generation
git merge main
# Resolve conflicts if any...
git push origin branch-1-report-generation
```

---

## Contact & Support

For questions about git workflow:
- Refer to this document first
- Check GitHub documentation: https://docs.github.com/en
- Ask Mario Agent for assistance

---

## Version History

- **v1.0** (July 4, 2026) - Initial git workflow setup
  - Created branching strategy
  - Defined commit message format
  - Established changelog process
  - Documented GitHub setup steps

---

**Last Updated:** July 4, 2026
**Maintained By:** Mario Agent
**Status:** Active
