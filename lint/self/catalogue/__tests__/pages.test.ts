import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, test } from 'vitest';

import { ROWS } from '../../../consumer/catalogue/rows.js';
import { cataloguePages, rulesTable } from '../pages.js';

const ROOT = resolve(import.meta.dirname, '../../../..');

const textsUnder = (folder: string): string =>
    readdirSync(join(ROOT, folder), { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && /\.(?:test\.ts|yaml)$/u.test(entry.name))
        .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'))
        .join('\n');

const words = (table: string): string =>
    table.replaceAll(/-{3,}|\s+/gu, ' ').replaceAll(/ +/gu, ' ');

describe('pages', () => {
    test('rulesTable: the reference page holds the table of today', () => {
        // Given - the committed page, which `npm run docs` writes
        const page = readFileSync(join(ROOT, 'docs/reference/rules.md'), 'utf8');

        // Then - every family, every rule, every reason, whatever the formatter made of the spaces
        const table = words(rulesTable());
        expect(words(page)).toContain(table);
    });

    test('cataloguePages: one page is generated', () => {
        // Given - the projections of this repository
        const pages = cataloguePages('/r').map(({ page }) => page);

        // Then - the table of rules
        expect(pages).toStrictEqual(['/r/docs/reference/rules.md']);
    });

    test('rulesTable: every rule it lists is proved by a test', () => {
        // Given - the text of every test and spec
        const proofs = `${textsUnder('lint/consumer')}\n${textsUnder('specs')}`;

        // Then - none is only a promise
        expect(ROWS.map(({ name }) => name).filter((name) => !proofs.includes(name))).toStrictEqual(
            [],
        );
    });
});
