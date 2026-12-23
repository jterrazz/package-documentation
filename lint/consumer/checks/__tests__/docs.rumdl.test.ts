import { describe, expect, test } from 'vitest';

import { findingOf, targetOf } from '../docs.rumdl.js';
import type { Warning } from '../docs.rumdl.js';

const warning = (rule: string, message = 'M', fixable = false): Warning => ({
    column: 2,
    file: 'docs/guides/a.md',
    fixable,
    line: 3,
    message,
    rule,
});

describe('docs.rumdl', () => {
    test('findingOf: gives a warning the name and the reason of our rule', () => {
        // Given - a warning of each rule we teach, and one we do not
        const names = ['MD001', 'MD025', 'MD040', 'MD041', 'MD051', 'MD057', 'MD009'].map(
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
        const messages = [warning('MD009', 'Trailing space', true), warning('MD056', 'Cells')].map(
            (one) => findingOf(one).message,
        );

        // Then - the command, or the page to read
        const why = 'why: a list or a table one renderer forgives, another shows as raw text';
        const read = 'read: docs/reference/rules.md#page-is-well-formed';
        expect(messages).toStrictEqual([
            `found: Trailing space (MD009) · ${why} · fix: run 'typescript fix', which repairs it · ${read}`,
            `found: Cells (MD056) · ${why} · fix: read https://rumdl.dev/md056/ · ${read}`,
        ]);
    });

    test('targetOf: the file a dead link names, from the root', () => {
        // Given - a dead link, and a warning about something else
        const targets = [
            warning('MD057', "Relative link '../x.md' does not exist"),
            warning('MD057', 'Something else'),
            warning('MD051', "Relative link 'x.md'"),
        ].map((one) => targetOf(one));

        // Then - only the first names one
        expect(targets).toStrictEqual(['docs/x.md', null, null]);
    });
});
