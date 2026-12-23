import { describe, expect, test } from 'vitest';

import { cli } from '../documentation-cli.specification.js';

describe('refusals', () => {
    test('refuses what it does not know, and a page that is not there', async () => {
        // Given - a flag it does not read, and a page nobody wrote
        // When - each runs
        const runs = [await cli.exec('render --watch'), await cli.exec('render gone.md')];

        // Then - each says why in four parts
        const read =
            'read: https://github.com/jterrazz/package-documentation/blob/main/docs/guides/render-pages.md#render-everything\n';
        expect(runs.map(({ exitCode, stderr }) => [exitCode, stderr.text])).toStrictEqual([
            [
                1,
                `found: \`documentation render\` has no flag --watch · why: a flag it does not read would be ignored, and the run would not be the one you asked for · fix: drop --watch, and name the pages to show, or none for all of them · ${read}`,
            ],
            [
                1,
                `found: gone.md is not a Markdown page of this folder · why: a run that shows nothing would look like one where everything is fine · fix: name Markdown pages from the root of the repository, such as README.md · ${read}`,
            ],
        ]);
    });
});
