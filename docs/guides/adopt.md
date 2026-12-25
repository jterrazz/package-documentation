# Adopt it with old pages

Your first run may print a hundred lines. You can turn the check on today, keep
the old pages as they are, and still refuse every new mistake.

## Record the debt

```sh
npx typescript baseline
```

With no `package.json`, a bare `npx typescript` fetches Microsoft's compiler instead. Use
the long form, for `baseline` here and for `fix` and `check` below:

```sh
npx --yes --package=@jterrazz/typescript@13 \
  --package=@jterrazz/documentation@1 \
  -- typescript baseline
```

It counts what is wrong now, rule by rule, in `.studio/baseline.json`, under `docs`.
Commit the file. From then on, `npx typescript check` passes while the counts hold.

- **One more finding of a rule fails the run.** The run then lists every finding of that
  rule, the old ones too, because it holds a count and cannot tell which one is new. Look
  at the pages you just changed.
- **One fewer asks you to lower the count.** `npx typescript fix` does it, so what
  you repaired stays repaired.

## Write the constitution

From version 1.1, every repository owes a `CONSTITUTION.md` at its root: what its
maintainer expects of it. One that upgrades without the page fails its check, on purpose.

1. **Copy the template**, `constitution.md`, to the root of the repository.
2. **Write the articles, if you are the maintainer.** Anyone else, an agent included, may only
   propose a first draft. Each article you worked out from the project ends on `_To confirm._`.
3. **Link it** from `CLAUDE.md`, and say there that an agent follows this page and never edits it.
4. **Confirm.** The maintainer corrects each marked article and removes its mark.

Not ready to write it today? Its absence is a finding like the others, and the baseline holds it.

## Repair in the order readers suffer

1. `link-resolves`, `link-anchor-resolves` and `html-link-resolves`: a dead link ends the visit.
2. `readme-answers-the-newcomer`: it is the page everyone opens first.
3. `page-opens-with-a-sentence` and `page-ends-with-next`: minutes of work per page.
4. `page-is-finishable` and `schema-fits-a-phone`: these ask you to think again, so take them one page at a time.

## Read what the check cannot

A page copied from a [template](https://github.com/jterrazz/package-documentation/tree/main/templates)
passes with its placeholders still in it: "one sentence" is a sentence. Read each copied
page once before you commit it.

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
