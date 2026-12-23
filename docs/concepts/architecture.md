# Architecture

Follow one page, `docs/guides/release.md`, from your disk to the line that says
its table is too wide for a phone.

## You run one command

`typescript check` reads your `studio.config.ts`. It finds `docs()` there, a preset:
one value that says what this package brings. Among other things, it names a module
to run. The toolchain starts that module in a process of its own.

```text
studio.config.ts
      │  presets: [docs()]
      ▼
typescript check
      │  starts the module
      ▼
lint/index.checker.ts
      │
      ├─▶ the manual   what files exist
      ├─▶ each page    what it says
      └─▶ rumdl        its Markdown
      │
      ▼
.studio/baseline.json  what is allowed
```

The package decides what is wrong with a page. The toolchain decides everything
else: which files to read, how to print a finding, what debt you recorded.

## The page is read once

`lint/kit/project/page.ts` turns the text into a value: its headings with the anchors
GitHub gives them, its links and pictures, its fenced blocks. Code, comments and
generated tables are blanked out first, with every character kept in place. So a
rule that finds a dash knows its exact line and column, and never finds one in code.

## A rule is a small function

Each rule takes that value and returns what it found and how to repair it. It reads
no file, so a test is one string and one expected line. The reason it prints comes
from its row in `lint/consumer/catalogue/manifest.json`, which also writes the
[table of rules](../reference/rules.md).

## Two tools are borrowed

[rumdl](https://rumdl.dev), a fast Markdown linter, already finds a dead link, a
missing anchor and a skipped heading level. The package runs it and gives its warnings
the names and the reasons of its own rules. [marked](https://marked.js.org) turns a
page into HTML for `documentation render`, with GitHub's stylesheet.

## Where things live

| Folder               | What it holds                                         |
| -------------------- | ----------------------------------------------------- |
| `lint/kit/`          | How a page, a manual and a repository are read        |
| `lint/consumer/`     | The rules, their catalogue and the preset             |
| `lint/self/`         | What writes the table of rules, never published       |
| `src/`               | The `documentation` command, and the default settings |
| `skills/write-docs/` | The agent skill, which routes to the manual           |

The page templates sit beside them in
[`templates/`](https://github.com/jterrazz/package-documentation/tree/main/templates),
one real file per kind of page.

## Next

- [Develop](../guides/develop.md) shows how to add a rule, step by step.
- [Decision 001](https://github.com/jterrazz/package-documentation/blob/main/docs/decisions/001-documentation-is-judged-by-a-package-of-its-own.md) says why this is not part of the toolchain.
