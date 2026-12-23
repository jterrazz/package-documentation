# Settings and API

Everything you can set, run or import, with its default.

## Settings

They live under `docs` in `studio.config.ts`. A repository that sets none is judged by every rule but `public-page-is-safe`.

| Setting  | Default                                       | What it does                                                                                 |
| -------- | --------------------------------------------- | -------------------------------------------------------------------------------------------- |
| `pages`  | `[]`                                          | Globs of Markdown to judge too, beside every `README.md`, `docs/`, the briefs and the skills |
| `public` | `false`                                       | `true` refuses a private network address and an e-mail address                               |
| `words`  | `{ 'the founder': 'you, or the maintainer' }` | Words you do not write, each with the one you do. Yours are added to it                      |

```ts
import { docs } from '@jterrazz/documentation/config';

export default {
    docs: {
        pages: ['wiki/**'],
        public: true,
        words: { utilise: 'use', whitelist: 'allowlist' },
    },
    kind: 'content',
    presets: [docs()],
};
```

`pages` leaves out a folder whose name starts with `_`, and `vendor/`, until a glob names it: `wiki/**` skips `wiki/_drafts/`, and `wiki/_drafts/**` reads it.

`words` reads every `README.md` and the pages of `docs/`, decision records aside. A word in a quote, a code span or a fenced block is left alone.

## Command

| Command                            | What it does                                  | Exit code                                     |
| ---------------------------------- | --------------------------------------------- | --------------------------------------------- |
| `documentation render [<page>...]` | Saves each page as a phone and a desk show it | `1` when a picture is broken or a page spills |
| `documentation --help`             | Prints the usage                              | `0`                                           |

The check itself has no command here: `typescript check`, `fix` and `baseline` run it.

## Functions

The shape of a manual is a pure function, for a program that watches several repositories. It reads no file itself, and importing it does not load the toolchain.

```ts
import { auditDocs, readDocsTree } from '@jterrazz/documentation';

const tree = readDocsTree('/path/to/a/clone', { content: false, publishable: true });

for (const { message, path, rule } of auditDocs(tree)) {
    process.stdout.write(`${rule} ${path} ${message}\n`);
}
```

| Export          | What it is                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `auditDocs`     | What breaks the shape of a manual: the families Manual and Decisions of the [rules](rules.md)                                                                            |
| `readDocsTree`  | Reads the manual of a clone. `content` says whether it holds no code, `publishable` whether npm receives it, and `members`, if you give it, the folders of its workspace |
| `DocsTree`      | What `auditDocs` takes. Build it yourself when the pages do not come from a disk                                                                                         |
| `DocsViolation` | One finding: its `rule`, its `path` and its four-part `message`                                                                                                          |
