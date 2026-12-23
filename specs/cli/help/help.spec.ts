import { describe, expect, test } from 'vitest';

import { cli } from '../documentation-cli.specification.js';

describe('help', () => {
    test('says how the command is used', async () => {
        // Given - someone who does not know it yet
        // When - they ask
        const result = await cli.exec('help');

        // Then - one page, and nothing went wrong
        expect(result.exitCode).toBe(0);
        expect(result.stdout).toMatch(`
            Usage: documentation render [<page>...]

            Shows pages as GitHub does: a phone in the dark, a desk in the light.
            It saves both under .artifacts/documentation/, then says what a phone cuts
            and which pictures are broken. With no page, it takes README.md and docs/.

              -h, --help  Print this help

            Read: https://github.com/jterrazz/package-documentation/blob/main/docs/guides/render-pages.md#render-everything
        `);
    });
});
