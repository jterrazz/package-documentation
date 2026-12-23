# Adopt it with old pages

Your first run may print a hundred lines. You can turn the check on today, keep
the old pages as they are, and still refuse every new mistake.

## Record the debt

```sh
npx typescript baseline
```

It counts what is wrong now, rule by rule, in `.studio/baseline.json`, under `docs`.
Commit the file. From then on, `npx typescript check` passes while the counts hold.

- **One more finding of a rule fails the run.** A new page starts clean.
- **One fewer asks you to lower the count.** `npx typescript fix` does it, so what
  you repaired stays repaired.

## Repair in the order readers suffer

1. `link-resolves`, `link-anchor-resolves` and `html-link-resolves`: a dead link ends the visit.
2. `readme-answers-the-newcomer`: it is the page everyone opens first.
3. `page-opens-with-a-sentence` and `page-ends-with-next`: minutes of work per page.
4. `page-is-finishable` and `schema-fits-a-phone`: these ask you to think again, so take them one page at a time.

## Leave a folder out

A folder that quotes somebody else, such as signed articles, keeps its own words.
Declare it, with your reason, and no rule reads it:

```ts
import { docs } from '@jterrazz/documentation/config';
import { defineConfig } from '@jterrazz/typescript/config';

export default defineConfig({
    kind: 'library',
    platform: 'node',
    presets: [docs()],
    typescript: {
        roots: {
            articles: { reason: 'signed by their authors, kept word for word', verbatim: true },
        },
    },
});
```

## In a monorepo

List `docs()` once, in the `studio.config.ts` of the root. A manual answers for the
whole repository, so a member that lists it is refused.

## If you come from the toolchain's own checks

Before version 13, `@jterrazz/typescript` judged pages itself. Move the debt with
three gestures: list `docs()`, delete `typescript.markdown` from your settings, and run
`npx typescript baseline`. Rules that opened on `markdown/` now open on `docs/`.

## Next

- [Rules](../reference/rules.md) says what each count stands for.
- [Write a page people finish](write-docs.md) has the templates to rewrite an old page from.
