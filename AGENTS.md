## Agent skills

### Issue tracker

Local markdown under `.scratch/` (gitignored). See `docs/agents/issue-tracker.md`.

### Triage labels

Canonical roles: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `CONTEXT.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.

### Testing and E2E

For every implementation ticket, read [test selection and E2E reuse](docs/agents/testing.md) before choosing validation. Assess existing coverage, reuse matching tests, and extend the shared suite when relevant behavior is missing. Record the choice, results, and any verification gaps in the ticket or completion report. Level 0 checks (syntax, lint, unit) run automatically. Browser runs (real WordPress E2E and the isolated Playwright suites) start only when the maintainer asks for them or accepts your proposal. This also covers "run the full test suite" steps in skills. The guide defines the levels and when the full suite applies.

### Code

When writing or reviewing PHP/JS/TS, apply these completion criteria to every changed function. Passing tests or a formatter does not establish readable design. These design rules also apply when a corresponding linter rule is disabled.

#### Scope and consistency

- **Read before extending.** Inspect the owning module, its callers, and one well-structured implementation of the same kind before editing. Reuse the established contract and extension point.
- **Small, intended diffs.** Implement the requested behavior and the local simplification needed to keep it readable. Preserve public methods, hooks, and stored contracts callers still use. Track unrelated cleanup separately; keep repository-wide formatting out of a functional change.
- **One style per module.** Use the repository's PHPCS, ESLint, Prettier, and EditorConfig rules where present; use WordPress standards where configuration is silent. Keep naming, indentation, imports, array/object layout, and error handling consistent within the file. When neighbors disagree, follow the documented standard and the strongest compliant implementation, rather than copying a weaker pattern. Apply formatting to owned changes only.

#### Structure and control flow

- **One job, one level of abstraction.** Give each function one responsibility; keep registration, permission decisions, execution, and result projection separate. Keep orchestration readable as named steps; move substantial validation, transformation, and I/O into cohesive helpers. Split by responsibility, not by an arbitrary line count.
- **Flat happy path.** Reject invalid inputs and unavailable prerequisites with guard clauses; use early `return` or `continue` to keep normal work unindented. Avoid an `else` after a branch that always exits. More than two nested control-flow levels inside a function is a review trigger: simplify it or explain the algorithmic need in the completion report. This is a project guardrail, not a universal complexity metric.
- **Readable decisions.** Give compound business conditions meaningful predicate names; keep predicates free of writes. Use explicit parentheses when mixing `&&` and `||`, positive names for booleans, and multiline conditions when needed. Use a ternary only for a simple value choice; nested ternaries and side effects inside conditions are unacceptable.
- **Choose the right branch structure.** Use a lookup table for cases that differ only by data or callback, and a `switch` for distinct behavior selected by one validated discriminator. Keep independent checks as guards. A table must reject unknown keys; replacing an `if` chain must preserve ordering and precedence. Exhaust `switch` statements over TypeScript unions with a `never` check.
- **Rule lives with its owner.** The operation family owns availability, permission, and dispatch metadata; central callers consume that table. Adding an operation should add a row to its owner, rather than another operation-name condition in integration code. Combine applicable constraints explicitly; last-assignment-wins must not overwrite a restriction.
- **Useful abstractions.** Extract helpers when they name a domain operation, isolate a side effect, or centralize a shared rule. Reuse one implementation of the same rule. Keep genuinely different rules separate even when their syntax resembles each other. Avoid speculative frameworks, boolean mode arguments that select unrelated jobs, and chains of helpers that merely forward arguments.

#### Contracts, errors, and cost

- **Names tell the truth.** Use one canonical identifier per operation, meta key, feature slug, and state across maps, tests, recovery, and annotations. Reuse existing constants. Prefer specific domain names over generic `data`, `result`, or `manager` when the value has a known role.
- **One representation per decision.** Derive discovery, execution, permission, and destructive classification from the owning definition. Keep defaults, schemas, and serializers aligned with that source instead of maintaining parallel lists of names.
- **Validate at the boundary.** Validate types, allowed fields, identifiers, and ranges before side effects; normalize supported input once and pass that representation inward. Unknown fields, bad types, secret-bearing input, and missing capabilities must fail closed where the contract forbids them. Treat missing, `null`, `false`, `0`, and empty strings according to the contract, rather than collapsing them through truthiness or `empty()`. Use strict comparisons on normalized values.
- **Explicit failure contract.** Follow the module's established error shape, such as `WP_Error`, and check failure results from WordPress and external APIs. Catch an error only where it can be handled, translated, or given useful context. Preserve its cause without exposing secrets. Empty catches, `@` suppression, and success-shaped defaults that conceal failure are unacceptable. Optional dependencies need an explicit unavailable result; a sibling's marketing upsell does not establish a lock.
- **Visible side effects.** Keep permission checks and projections free of mutations. Validate all prerequisites before the first write; make partial outcomes and recovery explicit when an operation cannot be atomic. Release owned locks, temporary files, and listeners on both success and failure using the appropriate cleanup mechanism.
- **Pay once for stable work.** Build definitions, schemas, and callback maps once per valid request context and reuse them; do not recompile `Contract::definitions()` for each validation or execution. Invalidate caches when their inputs change. Keep user/object-specific authorization current. Batch or prefetch repeated database/network reads in loops where supported; keep queries and returned collections bounded. Optimize a demonstrated cost, not a hypothetical one.

#### WordPress and UI conventions

- **WordPress boundaries.** Prefix globals `modula` / `wpchill`. Use text domain `modula-best-grid-gallery` for this plugin's strings; preserve the owning domain in shared code. Check capabilities for the target object, not role names. Verify nonces where the request requires CSRF protection; a nonce is not authorization. Validate/sanitize input for its contract, escape output for its destination, and use WordPress APIs or prepared SQL for persistence.
- **PHP conventions.** Follow WordPress naming and brace rules; declare method visibility and use `elseif`. Choose syntax and APIs compatible with the plugin's declared runtime requirements. Put namespace imports at file scope. Preserve hook callback signatures and document non-obvious array shapes, return/error contracts, and compatibility constraints.
- **JavaScript conventions.** Use `const` by default and `let` for reassignment, strict equality, braces for control blocks, and explicit promise failure handling. Keep static imports at module scope; retain intentional dynamic imports at runtime loading boundaries. Honor existing module entry points instead of reaching into private internals. Remove unused variables, imports, and obsolete branches from changed code.
- **React conventions.** Call ordinary Hooks at the top level of components/custom Hooks, before conditional returns. Keep rendering free of side effects. Derive values from existing props/state instead of synchronizing redundant state through Effects. Handle user actions in event handlers; use Effects to synchronize external systems, with complete dependencies and cleanup. Reuse the module's data-fetching layer.
- **Comments say why.** Explain invariants, WordPress quirks, and reasons for compatibility checks. Improve unclear structure and names before adding narration. Update documentation when a contract changes.
- **Leave the site as you found it.** Remove debug dumps, temporary traces, commented-out code, and bypassed hooks. Restore test-owned fixtures and plugin activation; preserve unrelated changes.

#### Required close-out

Before reporting completion, read every changed line in the context of the whole function. Fix style discrepancies, unnecessary nesting, duplicated rules, hidden side effects, and unchecked failures introduced by the change. Review deeper nesting against the guardrail above; renaming or hiding the same branch tree in trivial helpers does not reduce its complexity.

Run the existing syntax/style tools applicable to changed code and select behavioral coverage through the Testing and E2E guide above. Resolve new violations rather than weakening rules or adding blanket suppressions. A narrow suppression requires a concrete compatibility/tool limitation and a local explanation. Record checks, results, justified exceptions, and unavailable tooling or verification gaps; distinguish pre-existing failures from new ones.

Abilities-specific close-out: inspect the diff for new `'modula/` keys duplicating existing constants, and new `isset(…::callbacks()[$name])` operation dispatch in `class-integration.php`. Either hit must be resolved before completion.

These rules adapt [WordPress PHP standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/php/), [WordPress JavaScript standards](https://developer.wordpress.org/coding-standards/wordpress-coding-standards/javascript/), [WordPress security guidance](https://developer.wordpress.org/apis/security/), [Google's code review guidance](https://google.github.io/eng-practices/review/reviewer/looking-for.html), [Sonar's cognitive complexity guidance](https://www.sonarsource.com/blog/5-clean-code-tips-for-reducing-cognitive-complexity/), and React's [Rules of Hooks](https://react.dev/reference/rules/rules-of-hooks) and [Effect guidance](https://react.dev/learn/you-might-not-need-an-effect). The nesting trigger and operation-ownership rules are local project requirements.
