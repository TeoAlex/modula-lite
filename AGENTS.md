## Agent skills

### Issue tracker

Local markdown under `.scratch/` (gitignored). See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical roles: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Testing and E2E

For every implementation ticket, read [test selection and E2E reuse](docs/agents/testing.md) before choosing validation. Assess existing coverage, reuse matching tests, and extend the shared suite when relevant behavior is missing. Record the choice, results, and any verification gaps in the ticket or completion report.
