# Agent brief: `@jterrazz/documentation`

Judges a repository's pages, shows them as GitHub does, and carries the standard they are written by. This file routes; the manual says the rest, and [`docs/README.md`](docs/README.md) is its map.

[The constitution](CONSTITUTION.md) says what the maintainer expects of this package. Follow it, question it, and never edit it.

## Before you change something

| You change                    | Read first                                                |
| ----------------------------- | --------------------------------------------------------- |
| A rule                        | [Develop § Add a rule](docs/guides/develop.md#add-a-rule) |
| Where a file sits             | [Architecture](docs/concepts/architecture.md)             |
| A page, the skill, a template | [The standard](docs/guides/write-docs.md)                 |
| A test                        | [Test](docs/guides/test.md)                               |

## Commands

```sh
make install   # the dependencies
make build     # dist/, which every other command reads
make lint      # the static verdict, this package's own pages included
make test      # every suite; the render specs need chromium
make check     # the whole verdict: lint, test, mutation
npm run docs   # regenerate the table of rules
```

## Standing rules

- **Noise is worse than a missing rule.** A rule stays only when a real page got worse without it: run it over real repositories before you propose it.
- **Every rule has a row, a reason, a fix and a test.** The row is in `lint/consumer/catalogue/manifest.json`; never edit the generated table.
- **This package obeys its own rules**, and its pages are written for someone who arrived today.
- **Say "you" to the reader and "the maintainer" for who decides.** Never a job title.
