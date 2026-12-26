import { directory } from '@jterrazz/test';
import { describe, expect, test } from 'vitest';

import { cli } from '../cli.specification.js';

describe('code', () => {
    test('asks a repository of code for its manual, whatever its README answers', async () => {
        // Given - a library with the README a repository of content may live with
        const result = await cli
            .fixture(directory('./__fixtures__/readme-alone/'))
            .fixture(directory('./__fixtures__/code/'))
            .exec('check');

        // Then - the manual is missing, and this package says nothing else
        const rules = result.stdout.text.match(/^[^\n]+:\d+:\d+: error docs\([a-z-]+\)/gmu);
        expect([result.exitCode, rules]).toStrictEqual([
            1,
            ['docs/:1:1: error docs(manual-present)'],
        ]);
    });
});
