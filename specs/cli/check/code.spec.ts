import { directory } from '@jterrazz/test';
import { describe, expect, test } from 'vitest';

import { cli } from '../cli.specification.js';

describe('code', () => {
    test('asks a repository of code for its manual and its constitution, whatever its README answers', async () => {
        // Given - a library with the README a repository of content may live with
        const result = await cli.fixture(directory('./__fixtures__/code/')).exec('check');

        // Then - both are missing, and this package says nothing else
        const rules = result.stdout.text.match(/^\S+: error docs\([a-z-]+\)/gmu);
        expect([result.exitCode, rules]).toStrictEqual([
            1,
            [
                'docs/:1:1: error docs(manual-present)',
                'CONSTITUTION.md:1:1: error docs(constitution-present)',
            ],
        ]);
    });
});
