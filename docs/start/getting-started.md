# Getting started

In five minutes your repository tells you which of its pages lose a reader, and
how to repair each one.

## A repository with code

You need Node 24 and
[`@jterrazz/typescript`](https://github.com/jterrazz/package-typescript) 13, which
runs the check.

1. Install the package.

    ```sh
    npm install --save-dev @jterrazz/documentation
    ```

2. List `docs()` in your settings.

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

2. Run one command. `npx` fetches the two packages, and leaves nothing behind.

    ```sh
    npx --yes --package=@jterrazz/typescript@13 \
      --package=@jterrazz/documentation@1 \
      -- typescript check
    ```

`content` says that the repository holds no code to build, so only the checks that
mean something there run: these pages, names, comments and leaked secrets.

## Repair the first finding

Read a finding from left to right. This one comes from a page that links a file
somebody moved:

```text
docs/README.md:7:3:
  error docs(link-resolves):
  found: Relative link 'setup.md'
         does not exist
  why: a dead link ends the visit
  fix: correct the path,
       or remove the link
```

`npx typescript fix` repairs what a machine can: blank lines, a fence with no
language. The sentences are yours.

## Next

- [Write a page people finish](../guides/write-docs.md) has the standard behind the rules, and a template for each kind of page.
- [Adopt it with old pages](../guides/adopt.md) is for you if the first run printed a hundred lines.
