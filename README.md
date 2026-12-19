# GitHub [AA] for bb

GitHub issues and pull requests inside BB, with one-click agent dispatch.

A fork of bb's official [GitHub plugin](https://github.com/get-bb/bb/tree/desktop-v0.52.0/plugins/github)
(MIT), 0.2.1 at `desktop-v0.52.0` (`d7a3c5d`). What differs:

- **Own id and command.** Plugin id `github-aa`, CLI `bb github-aa`, so it can
  sit next to the built-in `github` plugin. Running both polls GitHub twice and
  shows two panels; turn the built-in one off with `bb plugin disable github`.
- **Send agent opens a draft.** Send agent, Review with agent and the list's
  Start/Review buttons open bb's New thread screen with the repo's project and
  the prompt filled in, instead of starting a thread. Check the provider,
  model, account and project, then send. The first new thread whose first
  message still names the issue or PR (`owner/repo#N`) gets the ⚡ link; a
  draft not sent within 24 hours, or across a plugin reload, is not linked.
- **Builds outside the bb monorepo.** UI components come from bb's `@bb`
  shadcn registry at the same tag (`components/ui`, `lib`), the SDK from npm.

Settings are not shared with the built-in plugin: set `extraRepos` and
`defaultProject` again for `github-aa`.

## Install

```sh
bb plugin install git:https://github.com/abashev/bb-plugin-github-aa.git@^0.4.1
bb plugin disable github
```

Or install **GitHub [AA]** from bb's plugin store.

![GitHub panel, Issues tab: open issues across tracked repositories with labels, status and a Start button for each](docs/issues-list.png)

## What it does

- **Sidebar panel** (GitHub logo, full width): Issues and Pull requests tabs
  across every tracked repo, with a repo filter (persisted in localStorage)
  and a New issue form.
- **Issue detail**: markdown body, comments, comment box, status,
  assignee, and label editing, plus "Send agent".
  Deep-linkable via the URL hash: `#/issues/<owner>/<repo>/<number>`.
- **GitHub PR thread tab**: shows the thread's pull request. With none
  linked, it lists open PRs from the thread project's repositories, with a
  Repository picker for any other tracked repo or all of them.
- **Send agent / Review with agent**: opens bb's New thread screen with a work
  prompt for the issue (or a review prompt for the PR) in the repo's BB
  project. Once sent, the issue/PR shows a ⚡ pill linking to the thread.
- **Homepage section**: recent open issues with the same Send agent buttons.
- **Mentions**: `@` or `#` in any composer completes GitHub issues and PRs; the
  selected item's title/body/state is attached as agent context at send time.
- **`bb github-aa` CLI**: `repos`, `issues [repo]`, `prs [repo]`, `sync` — also
  discoverable by agents through the plugin-commands skill. Each command takes
  `--json` (`{"ok":true,…}` on success, `{"ok":false,"error":{…}}` on failure)
  and `--help`, which prints its arguments and options and exits 0.

## Auth

Uses the GitHub CLI. If `gh auth status` passes, the plugin works; otherwise
it reports needs-configuration. No tokens are stored by the plugin.

## Which repos are tracked

- Every BB project source whose checkout has a GitHub `origin` remote
  (repo → project mapping is also how spawn picks the project).
- Plus the `extraRepos` setting: comma-separated `owner/repo` list. Entries that
  are not `owner/repo` — a `owner/*` wildcard, a bare owner, a typo — are not
  tracked; `bb github-aa repos` names them on stderr and the plugin log warns once
  per distinct set. Wildcards are not supported.
- `defaultProject` setting: where threads spawn for repos with no project.

```
bb plugin config github-aa set extraRepos "owner/repo, owner/other"
bb plugin reload github-aa
```

A background service refreshes immediately on startup, then waits 15 minutes
after each completed sync. Each tracked repository uses one bounded `gh api graphql`
request per sweep, using the existing GitHub CLI authentication. It fetches
100 open and 50 closed issues, plus 50 open and 30 closed or merged PRs,
ordered by creation time descending. Labels and assignees are each limited to
100 per item, matching the previous list commands. Repositories with Issues
disabled still sync PRs. Failed or incomplete repository responses retain that
repository’s cached rows.

Batching reduces list-fetch process invocations from four to one per repository
(75%). This does not measure GraphQL rate-limit point savings.
Background data may take 15 minutes plus sync time to refresh. The panel's
Refresh button, the `refresh` RPC, or `bb github-aa sync` starts a sync immediately.

Transient authentication failures and failures across all repositories retain
the existing retry backoff: 30 seconds, doubling to a five-minute cap, reset
after a successful sync. Partial repository failures use the normal interval.
The interval is internal policy; there is no polling setting.

## Development

```sh
npm install --include=dev
npm run typecheck
npm test
bb plugin build
bb plugin install .
```

To refresh the UI components for a newer bb, point `components.json` at that
`desktop-v<version>` tag and re-add them with `npx shadcn add @bb/<name>`.
