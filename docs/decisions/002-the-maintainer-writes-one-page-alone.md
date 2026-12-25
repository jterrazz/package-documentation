# ADR-002: The maintainer writes one page alone

**Status:** Accepted
**Date:** 2026-12-25

## Context

Agents write most of the code and most of the pages. They learn what a project wants by
reading it, so a mistake that stayed long enough reads as an intention. The README says what
the project does and the decision records say why it was built this way. Neither says what
the maintainer would refuse.

## Decision

Every repository holds a `CONSTITUTION.md` at its root, and three rules look after it.

- **It has one shape.** The same opening, the same five sections, articles numbered through
  the page. "Article 6" names one thing, in a review as in a conversation.
- **It is short.** 700 words, so it is read whole before a change.
- **Only the maintainer changes it.** The check cannot see who holds the pen. The page says so
  in its first lines, and each finding of the shape sends an agent to ask.
- **A guess is marked.** An article that ends on "To confirm" was understood from the project.
- **A repository with no code owes it too.** [ADR-001](001-documentation-is-judged-by-a-package-of-its-own.md)
  lets one live with a good README alone, because an architecture page would be filled with
  nothing there. What its maintainer expects is never nothing.

## Options

- **A section of the README.** Nothing to add, but anyone who rewrites the README rewrites it too.
- **A page of `docs/`.** It would sit among pages an agent is asked to keep up to date.
- **Ask it only where there is code.** Fewer red runs, and no answer for the repositories
  whose content matters most.

## What we lose

- Every repository that upgrades fails until the page exists, or its debt is recorded.
- The opening sentences are fixed, word for word, in English.
