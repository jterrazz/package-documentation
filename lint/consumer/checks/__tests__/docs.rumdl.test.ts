import { appendFileSync, mkdtempSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, test } from 'vitest';

import { findingOf, rumdl, targetOf } from '../docs.rumdl.js';
import type { Warning } from '../docs.rumdl.js';

const warning = (rule: string, message = 'M', fixable = false): Warning => ({
    column: 2,
    file: 'docs/guides/a.md',
    fixable,
    line: 3,
    message,
    rule,
});

const SEEN = {
    MD011: '(here)[a.md]',
    MD018: '##title',
    MD029: '1. one\n3. two',
    MD037: 'a ** bold ** word',
    MD042: '[here]()',
    MD052: '[here][nowhere]',
    MD056: '| A | B |\n| - | - |\n| 1 |',
    MD066: 'said[^1]',
    MD068: 'said[^1]\n\n[^1]:',
    MD069: '- - twice',
    MD070: '```md\n```js\nx\n```\n```text\n```',
    MD075: '| 1 | 2 |\n| 3 | 4 |',
    MD083: 'cafÃ©',
    MD086: '<!-- open',
    MD091: '<div>\n[here](a.md)\n</div>',
    MD092: '<<<<<<< HEAD\na\n=======\nb\n>>>>>>> main',
    MD094: Buffer.from('caf\u{E9}', 'latin1'),
};

const UNSEEN = [
    'one  ',
    '',
    '',
    '- a',
    '- b',
    '* * *',
    '*one* and _two_, https://example.com',
    '**A line in bold**',
    '',
    '#42 closed it',
].join('\n');

function rulesOn(pages: Readonly<Record<string, Buffer | string>>): string[] {
    const folder = mkdtempSync(join(tmpdir(), 'rumdl-'));
    const root = realpathSync(folder);
    const files = Object.keys(pages).map((name) => `${name}.md`);
    for (const [name, body] of Object.entries(pages)) {
        const path = join(root, `${name}.md`);
        writeFileSync(path, '# Title\n\n');
        appendFileSync(path, body);
        appendFileSync(path, '\n');
    }

    return rumdl(root, files, false)
        .warnings.map(({ file, rule }) => `${file} ${rule}`)
        .toSorted();
}

describe('docs.rumdl', () => {
    test('findingOf: gives a warning the name and the reason of our rule', () => {
        // Given - a warning of each rule we teach, and one we do not
        const names = ['MD001', 'MD025', 'MD040', 'MD041', 'MD051', 'MD057', 'MD056'].map(
            (rule) => findingOf(warning(rule)).rule,
        );

        // Then - our own vocabulary
        expect(names).toStrictEqual([
            'docs/page-has-one-title',
            'docs/page-has-one-title',
            'docs/fence-names-its-language',
            'docs/page-has-one-title',
            'docs/link-anchor-resolves',
            'docs/link-resolves',
            'docs/page-is-well-formed',
        ]);
    });

    test('findingOf: names the rule of rumdl behind the rest, and who repairs it', () => {
        // Given - a warning a machine repairs, and one it does not
        const messages = [warning('MD037', 'Spaces inside', true), warning('MD056', 'Cells')].map(
            (one) => findingOf(one).message,
        );

        // Then - the command, or the page to read
        const why = 'why: a list or a table one renderer forgives, another shows as raw text';
        const read =
            'read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#page-is-well-formed';
        expect(messages).toStrictEqual([
            `found: Spaces inside (MD037) · ${why} · fix: run 'typescript fix', which repairs it · ${read}`,
            `found: Cells (MD056) · ${why} · fix: read https://rumdl.dev/md056/ · ${read}`,
        ]);
    });

    test('targetOf: the file a dead link names, from the root', () => {
        // Given - a dead link, and a warning about something else
        const targets = [
            warning('MD057', "Relative link '../x.md' does not exist"),
            warning('MD057', "Relative link '/docs/x.md' does not exist"),
            warning('MD057', 'Something else'),
            warning('MD051', "Relative link 'x.md'"),
        ].map((one) => targetOf(one));

        // Then - both locations name the same file
        expect(targets).toStrictEqual(['docs/x.md', 'docs/x.md', null, null]);
    });

    test('rumdl: finds each fault a reader sees', () => {
        // Given - one page per rule, holding its fault alone
        // Then - each is found, by its own rule
        expect(rulesOn(SEEN)).toStrictEqual(Object.keys(SEEN).map((rule) => `${rule}.md ${rule}`));
    });

    test('rumdl: says nothing of what looks the same once shown', () => {
        // Given - loose spaces, two marks for one thing, a bare address, and the number of an issue
        // Then - nothing
        expect(rulesOn({ page: UNSEEN })).toStrictEqual([]);
    });
});
