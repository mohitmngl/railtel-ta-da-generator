# Changelog Summary

This folder contains changelog summaries for each completed feature branch.

## Structure

Each branch gets its own changelog file when the branch is explicitly marked complete by the user:

```
changelog-summary/
├── branch-1-report-generation.md
├── branch-2-preview-feature.md
├── branch-3-authentication.md
└── ...
```

## Changelog Format

Each changelog file includes:
- Summary of the branch
- Process changes
- Fundamental changes
- Technical changes
- Files modified
- Testing performed
- Status and date

## When Changelogs Are Created

**IMPORTANT:** Changelogs are created ONLY when:
- User explicitly says: "branch is finished", "mark branch complete", or similar
- All testing is complete
- Branch is ready for merge to main

**DO NOT create changelogs:**
- For every commit
- During active development
- Unless explicitly requested by user

## Example Changelog Entry

See `branch-1-report-generation.md` for the first example (once created).

---

**Status:** Ready for first changelog entry when branch-1-report-generation is marked complete.
