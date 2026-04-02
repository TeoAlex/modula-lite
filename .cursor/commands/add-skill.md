---
description: Scaffold a new Cursor Agent Skill under .cursor/skills/ for this repository
---

# Add skill (Modula repo)

Use this when the user wants a **new project-scoped Agent Skill** (workflow, conventions, or domain notes) shared with anyone cloning **modula-lite**.

## Rules

1. **Path**: `.cursor/skills/<skill-kebab-name>/SKILL.md` (required filename inside the folder).
2. **Never** create or edit skills under `~/.cursor/skills-cursor/` (reserved for Cursor built-ins).
3. **Frontmatter** (required on `SKILL.md`):

```yaml
---
name: short-kebab-id
description: Third-person summary of WHAT the skill does and WHEN to apply it (triggers, file types, tasks). Max ~1024 chars.
---
```

4. **Body**: Short title, then sections the agent can scan quickly: scope, source-of-truth paths, step-by-step checklist, “do not” list, file map table if useful.
5. **Quality bar**: Match the depth and structure of `apps/settings-editor/SKILL.md` — concrete paths, regen/build commands, and clear separation of PHP vs React vs generated artifacts.
6. If the user’s intent is vague, ask briefly: purpose, when the agent should auto-apply it, and whether it should live **only in this repo** vs personal `~/.cursor/skills/`.

## After creation

- Mention that **Rules for AI** / skill discovery may need the new skill folder committed.
- Optionally suggest adding a one-line pointer in `README` or team docs **only if** the user wants visibility outside Cursor.
