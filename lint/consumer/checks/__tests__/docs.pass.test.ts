import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, onTestFinished, test } from 'vitest';

import { textsOf } from '../docs.pass.js';

function checkout(): string {
    const root = mkdtempSync(join(tmpdir(), 'docs-pass-'));
    onTestFinished(() => {
        rmSync(root, { force: true, recursive: true });
    });
    mkdirSync(join(root, 'specs'));
    writeFileSync(join(root, 'specs/example.ts'), 'draw("banner.png")');
    return root;
}

describe('docsPass', () => {
    test('keeps pages outside the manual and all production text for address checks', () => {
        // Given - a test, a source file and a Markdown target outside the pages being judged
        const root = checkout();
        writeFileSync(join(root, 'specs/notes.md'), '# Target');
        writeFileSync(join(root, 'main.ts'), 'run()');

        // Then - a test that cannot contribute an address or an anchor is left unread
        expect(textsOf(root, ['specs/example.ts', 'specs/notes.md', 'main.ts'])).toStrictEqual([
            ['specs/notes.md', '# Target'],
            ['main.ts', 'run()'],
        ]);
    });

    test('an asset may be named only by a test, and a binary contributes no text', () => {
        // Given - a binary image and its only reference
        const root = checkout();
        mkdirSync(join(root, 'docs/_assets'), { recursive: true });
        writeFileSync(join(root, 'docs/_assets/banner.png'), Buffer.of(0, 1));

        // Then - the scan retains the test and the binary has an empty text
        expect(textsOf(root, ['specs/example.ts', 'docs/_assets/banner.png'])).toStrictEqual([
            ['specs/example.ts', 'draw("banner.png")'],
            ['docs/_assets/banner.png', ''],
        ]);
    });
});
