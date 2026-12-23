import { specification } from '@jterrazz/test';
import { resolve } from 'node:path';
import { afterAll } from 'vitest';

const REPOSITORY = resolve(import.meta.dirname, '../..');

/** `typescript` as a repository runs it, judging with the preset of this build: `npm run build` first. */
// oxlint-disable-next-line jterrazz/cli-runs-the-product-binary -- this package is a pass of `typescript check`, so that command is where a reader meets it
export const { cleanup, cli } = await specification.cli(
    resolve(REPOSITORY, 'node_modules/.bin/typescript'),
    {
        defaults: {
            // invariant: the specs read a terminal's report, which a GitHub job's `GITHUB_ACTIONS=true` replaces.
            GITHUB_ACTIONS: null,
            STUDIO_TEST_REPO: REPOSITORY,
            TYPESCRIPT_CHECK_PASSES: 'presets',
        },
    },
);

afterAll(cleanup);
