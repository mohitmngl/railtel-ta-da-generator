# Git Rules & Workflows

This folder contains reference documentation for the git workflow, branching strategy, and rules for the RailTel TA/DA Management System project.

## Contents

- **GIT_WORKFLOW.md** - Complete git workflow guide including:
  - Branching strategy
  - Branch naming conventions
  - Workflow rules
  - Commit message format
  - Changelog process
  - Pull request process
  - GitHub setup instructions
  - Common commands
  - Best practices
  - Troubleshooting

## Quick Reference

### Branch Naming
```
branch-{number}-{feature-name}
```
Examples: `branch-1-report-generation`, `branch-2-preview-feature`

### Key Rules
1. Never commit directly to main
2. One feature per branch
3. Create changelog ONLY when branch is explicitly marked complete
4. No force pushes
5. Test thoroughly before marking branch complete

### When to Create Changelog
- ONLY when user explicitly says: "branch is finished", "mark branch complete"
- Location: `changelog-summary/branch-{n}-{name}.md`

---

**For detailed instructions, see [GIT_WORKFLOW.md](GIT_WORKFLOW.md)**
