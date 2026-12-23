import { directory } from '@jterrazz/test';
import { describe, expect, test } from 'vitest';

import { cli } from '../documentation-cli.specification.js';

// outside: these two open Chromium, with no window: `npx playwright install chromium` once.
const shop = cli.fixture(directory('./__fixtures__/pages/'));

describe('pages', () => {
    test('saves a page as each screen shows it', async () => {
        // Given - a page with one picture of its own
        // When - it is shown
        const result = await shop.exec('render whole.md');

        // Then - nothing to say, and two pictures to look at
        expect([result.exitCode, result.stdout.text]).toStrictEqual([
            0,
            '1 page(s) shown on a phone and a desk, saved in .artifacts/documentation/\n',
        ]);
        expect(
            ['phone.png', 'desk.png'].map(
                (name) => result.file(`.artifacts/documentation/whole-${name}`).exists,
            ),
        ).toStrictEqual([true, true]);
    });

    test('fails on a broken picture, and says what the phone cuts and what lives elsewhere', async () => {
        // Given - a README with one of each
        // When - it is shown
        const result = await shop.exec('render README.md');

        // Then - one line each, and no request left the machine
        expect(result.exitCode).toBe(1);
        expect(result.stdout).toMatch(`
            broken  README.md  lost.png
            cut     README.md  {{number}} px of a table: One long column Another long column A th
            remote  README.md  https://img.example/a.svg
            1 page(s) shown on a phone and a desk, saved in .artifacts/documentation/
        `);
    });
});
