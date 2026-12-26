# Getting started

In five minutes your repository tells you which of its pages lose a reader, and
how to repair each one.

## What the check expects

It looks at the shape of your documentation, not only at the words. Without that shape,
the first run is mostly red.

| It looks for              | What it holds                                                             |
| ------------------------- | ------------------------------------------------------------------------- |
| `README.md`               | Four sections: `Why it exists`, `How it works`, `Try it`, `Find your way` |
| `CLAUDE.md`, the brief    | What a coding agent reads first. It names `docs/README.md`                |
| `docs/README.md`, the map | One line per page of `docs/`                                              |
| Three pages in `docs/`    | `concepts/architecture.md`, `guides/develop.md` and `guides/test.md`      |

A repository with no code may live with a good README alone. If it has a `docs/`, it
owes the brief and the map, and not the three pages.

If you also work with Codex, give both agents one brief. From the repository
root, with a regular `CLAUDE.md` and no `AGENTS.md`, run `ln -s CLAUDE.md AGENTS.md`.
Commit the relative link. If either name already links to the other, leave it
in place. If both are files, reconcile their instructions before replacing
either one. Check the link in a fresh checkout with `git ls-files -s AGENTS.md`
and `readlink AGENTS.md`. For the link above, Git shows mode `120000` and
the target is `CLAUDE.md`.

There are two ways in:

- **Little is written yet.** Copy the
  [templates](https://github.com/jterrazz/package-documentation/tree/main/templates),
  fill them in, and remove from the map the pages you do not have.
- **Many pages exist.** [Record today's state first](../guides/adopt.md). The check then
  refuses new mistakes only, and you repair the old ones at your own pace.

## A repository with code

You need Node 24 and
[`@jterrazz/typescript`](https://github.com/jterrazz/package-typescript) 13, the tool
that builds and checks a TypeScript project. It runs this check with its own.

1. Install the package.

    ```sh
    npm install --save-dev @jterrazz/documentation
    ```

2. List `docs()` in your settings. It is a preset: the checks a package brings, turned
   on by one word. `kind` says what the repository is, here a library.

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

3. Run your checks.

    ```sh
    npx typescript check
    ```

A new pass, `Documentation (@jterrazz/documentation)`, prints what it found. Each
line opens on the page, the line and the column, so your editor can jump there.

## A repository with no code

An infrastructure, a set of notes, a project in Go: there is no `package.json`,
and you do not need to add one. Two steps.

1. Write `studio.config.ts` at the root.

    ```ts
    import { docs } from '@jterrazz/documentation/config';

    export default { kind: 'content', presets: [docs()] };
    ```

2. Run one command. `npx` fetches the two packages and installs nothing in your
   repository. Add `.artifacts/` to your `.gitignore`: the check keeps its last verdict there.

    ```sh
    npx --yes --package=@jterrazz/typescript@13 \
      --package=@jterrazz/documentation@1 \
      -- typescript check
    ```

`content` is the kind of a repository that holds no code to build. Only the checks that
mean something there run: these pages, names, comments and leaked secrets.

Keep the long form for the two other commands. A bare `npx typescript` fetches
Microsoft's compiler, a different tool, and fails on `error TS6231`.

```sh
# repair what a machine can
npx --yes --package=@jterrazz/typescript@13 \
  --package=@jterrazz/documentation@1 \
  -- typescript fix

# record what is wrong today
npx --yes --package=@jterrazz/typescript@13 \
  --package=@jterrazz/documentation@1 \
  -- typescript baseline
```

## Repair the first finding

Your terminal prints each finding on one line. Here is one, folded to fit a phone, from
a page that links a file somebody moved:

```text
docs/README.md:7:3:
  error docs(link-resolves):
  found: Relative link 'setup.md'
         does not exist
  why: a dead link ends the visit
  fix: correct the path,
       or remove the link
  read: https://github.com/jterrazz/…
        /rules.md#link-resolves
```

`read` opens the rule and its reason. `typescript fix` repairs what a machine can, such
as a fence with no language. The sentences are yours.

## Next

- [Write a page people finish](../guides/write-docs.md) has the standard behind the rules, and a template for each kind of page.
- [Adopt it with old pages](../guides/adopt.md) is for you if the first run printed a hundred lines.
