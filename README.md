# @jterrazz/documentation

Checks that a repository's pages can be found, read and trusted. It finds the
dead link, the schema a phone cuts in half and the page nobody can reach, then
says how to repair each one.

## Why it exists

A page goes wrong in silence. Someone renames a heading, and GitHub opens the
link at the top of the page without a word. A diagram looks fine on a laptop,
and is unreadable on the phone where the page is opened. No test fails.

Linters for Markdown check the punctuation of the file. This package checks what
the reader meets: does the link land, does the first line say what I get, where
do I go next?

## How it works

You write pages. One word in your settings turns the check on. It runs inside
[`@jterrazz/typescript`](https://github.com/jterrazz/package-typescript), the tool that
builds and checks a TypeScript project, and that also runs where there is no code.

```text
your README and docs/
        │
        ▼
  typescript check ──▶ what is wrong,
        │              why it matters,
        │              how to repair it
        ▼
documentation render ─▶ each page, on a
                        phone and a desk
```

- **The check** runs offline in a few seconds. It never judges taste, only what
  a reader trips on. [Every rule and its reason](docs/reference/rules.md).
- **The pictures** show each page as GitHub would, dark on a phone and light on
  a desk. [Look at your pages](docs/guides/render-pages.md).
- **The standard** says how to write a page worth finishing, with templates to
  copy. [Write a page people finish](docs/guides/write-docs.md).

## Try it

In a TypeScript project that already uses `@jterrazz/typescript` 13:

```sh
npm install --save-dev @jterrazz/documentation
```

```ts
// studio.config.ts
import { docs } from '@jterrazz/documentation/config';
import { defineConfig } from '@jterrazz/typescript/config';

export default defineConfig({
    kind: 'library',
    platform: 'node',
    presets: [docs()],
});
```

```sh
npx typescript check
```

`docs()` is a preset: the checks a package brings, turned on together. A dead anchor
then reads like this, on one line in your terminal and folded here to fit a phone:

```text
README.md:12:5:
  error docs(link-anchor-resolves):
  found: Link anchor '#instal'
         does not exist
  why: GitHub opens the page at its top
       without a word, and the reader
       hunts for the passage
  fix: copy the anchor from the heading
       it names, or link the page alone
  read: https://github.com/jterrazz/…
        /rules.md#link-anchor-resolves
```

The first run expects a certain shape: a README with four sections, a short brief for
coding agents, a small `docs/`, and one page only the maintainer writes, the constitution.
[See it, and the two ways in](docs/start/getting-started.md#what-the-check-expects).

No code in your repository, and no `package.json`? It works there too, with
[one command and nothing to install](docs/start/getting-started.md#a-repository-with-no-code).

## Find your way

| You want to                         | Read                                             |
| ----------------------------------- | ------------------------------------------------ |
| Check your first repository         | [Getting started](docs/start/getting-started.md) |
| Write a page people finish          | [The standard](docs/guides/write-docs.md)        |
| Turn it on where many pages are old | [Adopt it with old pages](docs/guides/adopt.md)  |
| Know what a rule asks, and why      | [Rules](docs/reference/rules.md)                 |
| Know what it will never do          | [The constitution](CONSTITUTION.md)              |
| Change this package                 | [Develop](docs/guides/develop.md)                |
| See every page                      | [The map](docs/README.md)                        |

## License

MIT
