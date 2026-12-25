import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import process from 'node:process';
import { describe, expect, test } from 'vitest';

const ROOT = resolve(import.meta.dirname, '../..');

describe('index', () => {
    test('the entry loads where nothing is installed, so a program that audits a manual carries no toolchain', () => {
        // Given - the built package alone, in a folder with no dependency to find, and a program that imports it
        const folder = mkdtempSync(join(tmpdir(), 'documentation-'));
        cpSync(join(ROOT, 'dist'), folder, { recursive: true });
        writeFileSync(
            join(folder, 'program.mjs'),
            "import { auditDocs, readDocsTree } from './index.js';\nconst tree = readDocsTree('.', { content: false, publishable: false });\nconsole.log(auditDocs(tree).map(({ rule }) => rule).join());\n",
        );

        // When - Node runs it, since the test runner would look for a dependency in this checkout
        const { stderr, stdout } = spawnSync(process.execPath, ['program.mjs'], {
            cwd: folder,
            encoding: 'utf8',
        });

        // Then - it judged the folder it stands in
        expect([stdout, stderr]).toStrictEqual([
            'docs/manual-present,docs/constitution-present\n',
            '',
        ]);
    });
});
