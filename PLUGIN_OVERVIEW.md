See the open issues and pull requests of your repositories inside bb. Hand one to an agent with one click.

## A fork of bb's GitHub plugin

GitHub [AA] is a fork of bb's official [GitHub plugin](https://github.com/get-bb/bb/tree/desktop-v0.52.0/plugins/github) 0.2.1. What differs:

- Send agent and Review with agent open bb's New thread screen with the project and prompt filled in, instead of starting a thread right away.
- Its own id and command, `github-aa` and `bb github-aa`. Turn off the built-in GitHub plugin, or both poll GitHub and show two panels. Settings are not shared, so set Extra repositories and Default project again.

![GitHub panel, Issues tab: open issues across tracked repositories with labels, status and a Start button for each](https://raw.githubusercontent.com/abashev/bb-plugin-github-aa/main/docs/issues-list.png)

## What you get

- A GitHub panel with Issues and Pull requests tabs across every tracked repository. It has a repository filter and a New issue form.
- Issue details: body, comments, a comment box, and editing of status, assignee, and labels.
- A GitHub PR thread tab. It shows the thread's pull request, or lists open pull requests from the thread project's repositories. Its Repository picker selects another repository or all of them.
- Send agent on an issue, or Review with agent on a pull request. bb opens the New thread screen with the repository's project and the prompt filled in, so you can check the provider, model and account before you send. The thread you send is linked from the item.
- Mentions. Type `@` or `#` in any composer to attach an issue or pull request. Its title, body, and state go to the agent at send time.

## How it works

The plugin tracks every bb project whose checkout has a GitHub `origin` remote. Add more repositories in the Extra repositories setting as a comma-separated `owner/repo` list. Choose a Default project for repositories that are not attached to a project. A background service refreshes the cache at startup, then waits 15 minutes after each completed sync to reduce background GitHub traffic. Press Refresh in the panel to update now.

## For agents

The `bb github-aa` command lists cached data. Use `bb github-aa repos`, `bb github-aa issues [owner/repo]`, `bb github-aa prs [owner/repo]`, or `bb github-aa sync`. Every command accepts `--json`, and `bb github-aa --help` or `bb github-aa <command> --help` prints the arguments and options and exits 0.

## Requirements

The GitHub CLI must be installed and signed in with `gh auth login`. See https://cli.github.com for installation. The plugin uses your `gh` session and stores no tokens. Until `gh auth status` passes, the plugin reports that it needs configuration.
