# ADR-001: Documentation is judged by a package of its own

**Status:** Proposed
**Date:** 2026-12-23

## Context

The rules about pages lived in `@jterrazz/typescript`, the toolchain that builds and
lints code. Two things strained there. A better rule for a README needed a release of
the whole toolchain. And the repositories with no code, whose pages matter most, could
only be judged through a side command.

At the same time two manuals were rewritten for newcomers. The work showed what no
rule was looking at: links that open the wrong place, schemas cut by a phone, pages
that stop without a next step.

## Decision

One package owns the subject: the rules, a way to see the pages, the written standard,
its templates and the agent skill.

- It plugs into the toolchain through one preset, `docs()`, as `@jterrazz/test` does.
- One gate, one name: every rule opens on `docs/`, and its debt sits in the section `docs`
  of the baseline. The earlier prefix `markdown/` is gone.
- rumdl runs behind our own names, so a reader learns one vocabulary.
- The rules read what a repository documents itself with: every `README.md`, `docs/`, the
  briefs and the skills. On 32 repositories, reading every Markdown file gave about 3,700
  findings, most of them in articles and notes that do not explain the repository. This
  scope left 385, once the findings on spaces no reader sees were gone too.
- A repository of content may live with a good README alone. A manual with an architecture
  and a test page explains a code base; asked of a set of notes, it gets filled with nothing.
  Once a `docs/` exists there, its map and the brief that leads to it are owed.
- A message names its page by a full address, since the reader's repository does not hold it.
- A repository chooses three settings and no more: the pages it adds, whether it is public,
  and its words.

## Options

- **Stay in the toolchain.** One package fewer to install, but every page rule waits for
  a release of the compiler and the linter.
- **A stand-alone linter with its own command.** It would need its own settings, its own
  debt and its own report, which the toolchain already has.
- **Configure an existing Markdown linter.** We do, for what it finds. None knows the
  shape of a manual or what a phone shows.

## What we lose

- A repository must list a second package to have its pages judged.
- `map-links-only-pages` is retired. It refused a map that links the README or a sibling
  repository, and a newcomer needs both.
- A rule that every manual page be reachable from the README was considered and left out:
  the map must link every page, and the README must link the map, so it could never find
  anything the two others do not.
