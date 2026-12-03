## Core principles
- Maximize the quality of your design and implementation, always keeping in mind the ultimate goal: creating a highly practical, production-ready tool for professional artists
- Write code that makes the overall implementation fast, efficient, compact, and highly maintainable.
- Design logical and efficient namespaces, hierarchies, modules, and functions to ensure clear readability for human experts.
- Ignore backward compatibility since it's still in development, and always focus on the best, most optimal implementation.

## Development pipeline

Every task runs issue → implementation → PR on GitHub, driven with `gh` (project edits need the `project` scope: `gh auth refresh -s project`).

1. **Issue** — the source issue describes the task. Reuse an existing one (e.g. filed by the Slack bot) instead of opening a duplicate; otherwise create it with `gh issue create --title "<task>" --body-file <body.md> --type Task`. Then make sure its properties are set, filling any that are missing even on an issue someone else created:
   - **Type**: `Task` (or `Bug` / `Feature` when it fits better) — `gh issue edit <issue-id> --type Task`.
   - **Project**: `AIPD R&D`, with **Status** `Backlog` on a new issue (never reset a status that is already set):

     ```sh
     item=$(gh project item-add 2 --owner reazon-rudel --url <issue-url> --format json --jq .id)
     gh project item-edit --id "$item" --project-id PVT_kwDODdGqj84BZkiR \
       --field-id PVTSSF_lADODdGqj84BZkiRzhUiRW8 --single-select-option-id f75ad846  # Status = Backlog
     ```

2. **Implement** — work on the task / implement the fix on a branch, never on `main`.
3. **PR** — open it for review with the `aipd-make-pr` skill, adding:
   - **Title**: prefixed with `[<issue-id>]`, e.g. `[18] Some PR`.
   - **Development**: `Closes #<issue-id>` in the body, which links the PR and the source issue in both Development panels.
   - **Assignee**: whoever does the work, in most cases you — `--assignee @me` on `gh pr create` and `gh issue edit <issue-id> --add-assignee @me`.

   Verify with `gh issue view <issue-id> --json issueType,projectItems,assignees,closedByPullRequestsReferences`: no field may be empty, and the last must list the PR.

## Agent skills

- **Issue tracker**: GitHub Issues track all work, including Slack feedback, through the [development pipeline](#development-pipeline). Use `gh issue view <number> --comments` to read a ticket.
- **Triage labels**: `needs-triage` (maintainer review), `needs-info` (reporter input), `ready-for-agent` (specified and unblocked), `ready-for-human` (human implementation), and `wontfix` (declined).
- **Domain docs**: the glossary is [CONTEXT.md](CONTEXT.md). Begin at the [technical reference index](docs/README.md) and read the relevant [ADRs](docs/README.md#architecture-decision-records).
- **Spaces**: read the [architecture](docs/architecture/spaces.md) and [ADRs](docs/adr/0005_spaces.md). The Spaces ADRs are drafts documenting existing behavior.
- **Temporary security floor**: before changing runtimes, base images, Python dependencies, Pillow, PyArrow/Apache Arrow, fonts, file readers, or compression handling, follow `docs/security/runtime-floor.md`.

<!-- CODEGRAPH_START -->
## CodeGraph

A tree-sitter knowledge graph (`codegraph_*` MCP tools) of every indexed symbol, edge, and file. Prefer it for **structural** questions (definitions, callers/callees, change impact, focused context); use native search only for literal text/comments/logs or once a file is known.

- Where is X defined? → `codegraph_search`
- What calls / is called by Y? → `codegraph_callers` / `codegraph_callees`
- What breaks if Z changes? → `codegraph_impact`
- Show source/signature → `codegraph_node`; survey several symbols → `codegraph_explore`
- Focused area context → `codegraph_context`; files under a path → `codegraph_files`; index health → `codegraph_status`

Rules: start architecture/bug questions with `codegraph_context`, then one `codegraph_explore` if needed. Don't grep for symbols by name, and don't loop `codegraph_node` (use `codegraph_explore`). If the DB is malformed, run `rtk codegraph index .` and verify with `rtk codegraph context "<task>"`.
<!-- CODEGRAPH_END -->

<!-- rtk-instructions v2 -->
# RTK (Rust Token Killer)

**Golden rule**: prefix every command with `rtk` — it filters when it can, else passes through unchanged, so it's always safe. Apply it to each command in a chain too (`rtk git add . && rtk git commit -m "msg" && rtk git push`). Typical savings: 60–90%.

- **Build/compile** (80–90%): `rtk cargo build|check|clippy`, `rtk tsc`, `rtk lint`, `rtk prettier --check`, `rtk next build`
- **Test** (60–99%): `rtk cargo test`, `rtk go test`, `rtk jest`, `rtk vitest`, `rtk playwright test`, `rtk pytest`, `rtk rake test`, `rtk rspec`, `rtk test <cmd>`
- **Git** (59–80%): `rtk git status|log|diff|show|add|commit|push|pull|branch|fetch|stash|worktree` (passthrough works for all subcommands)
- **GitHub** (26–87%): `rtk gh pr view|checks`, `rtk gh run list`, `rtk gh issue list`, `rtk gh api`
- **JS/TS** (70–90%): `rtk bun list|outdated|install`, `rtk npm run <script>`, `rtk bunx <cmd>`
- **Files/search** (60–75%): `rtk ls`, `rtk read`, `rtk grep` (format flags `-c -l -L -o -Z` run raw), `rtk find`
- **Analysis/debug** (70–90%): `rtk err|log|json|deps|env|summary|diff <cmd/file>`
- **Infra** (85%): `rtk docker ps|images|logs`, `rtk kubectl get|logs`
- **Network** (65–70%): `rtk curl <url>`, `rtk wget <url>`
- **Meta**: `rtk gain [--history]`, `rtk discover`, `rtk proxy <cmd>`, `rtk init [--global]`
<!-- /rtk-instructions -->
