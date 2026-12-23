import { specification } from '@jterrazz/test';
import { resolve } from 'node:path';
import { afterAll } from 'vitest';

const REPOSITORY = resolve(import.meta.dirname, '../..');

/** The checker program the toolchain starts for one member of a workspace, with this build: `npm run build` first. */
export const { cleanup, cli } = await specification.cli(
    `node ${REPOSITORY}/node_modules/@jterrazz/typescript/dist/checker.js --preset ${REPOSITORY}/dist/checker.js`,
);

afterAll(cleanup);
