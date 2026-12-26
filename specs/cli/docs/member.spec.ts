import { directory } from '@jterrazz/test';
import { describe, expect, test } from 'vitest';

import { cli } from '../checker-cli.specification.js';

describe('member', () => {
    test('refuses to judge one member of a workspace, whose root holds the manual', async () => {
        // Given - a member that lists docs()
        // When - the toolchain asks for its pass
        const result = await cli
            .fixture(directory('../__fixtures__/holds/'))
            .fixture(directory('../__fixtures__/article/'))
            .exec('docs --member packages/a');

        // Then - it says where docs() goes
        expect([result.exitCode, result.stdout.text]).toStrictEqual([
            1,
            'found: packages/a lists docs() · why: a manual answers for a whole repository, and only its root holds one · fix: list docs() in the studio.config.ts of the root, and take it out of the one of packages/a · read: https://github.com/jterrazz/package-documentation/blob/main/docs/guides/adopt.md#in-a-monorepo\n',
        ]);
    });
});
