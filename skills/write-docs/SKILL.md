---
name: write-docs
description: 'Write, rewrite or review a page of documentation: a README, a guide, a concept, a reference, a map, a decision record. Use before touching any page a person will read, or when `typescript check` prints a `docs(...)` finding.'
---

# Write a page of documentation

The standard is one page, [Write a page people finish (docs/guides/write-docs.md)](../../docs/guides/write-docs.md). Read it before the first sentence. This skill is the order to work in.

## The method

1. **Read the code first.** Run the thing. A page written from another page repeats its mistakes.
2. **Name the reader and the one job.** The first table of the standard gives the folder and the length. Two jobs are two pages.
3. **Copy the template** of that kind of page from `node_modules/@jterrazz/documentation/templates/`: `readme.md`, `map.md`, `concept.md`, `guide.md`, `reference.md` or `decision.md`.
4. **Write.** An example before the general case, "you" for the reader, "the maintainer" for who decides.
5. **Run every command on the page**, and paste the output you got.
6. **Judge it:** `npx typescript check`. A finding carries its own fix; the reasons are in `docs/reference/rules.md`.
7. **Look at it:** `npx documentation render <page>`, then open the phone picture. See `docs/guides/render-pages.md`.
8. **Have a newcomer read it.** Hand the page alone to someone, or to a fresh agent, that knows nothing of the project. Ask what it is for, what to do first and what stayed unclear.
9. **Correct the page** where they stumbled, never your question. Then read only the titles, top to bottom: they should tell the story.

## The page you never edit

`CONSTITUTION.md` belongs to the maintainer. Read it before you change the project, and cite its articles by number.

- To question it, or when a finding names it, ask the maintainer. Give the article, the case and the sentence you would write. `typescript fix` may still align its Markdown.
- Never change the page to make the code right: the code is what moves.
- Where there is none, propose a first draft from the template `constitution.md`, in the maintainer's first person. End each article you inferred with `_To confirm._`, and never remove that mark yourself.

## When a rule seems wrong

Say so with the page and the finding. Do not bend a good sentence to please a rule: noise is worse than a missing rule, and `docs/guides/develop.md` says how one changes.
