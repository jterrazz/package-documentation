import { specification } from '@jterrazz/test';
import { resolve } from 'node:path';
import { afterAll } from 'vitest';

/** The `documentation` command as it ships: `npm run build` first. */
export const { cleanup, cli } = await specification.cli(
    resolve(import.meta.dirname, '../../dist/documentation.js'),
);

afterAll(cleanup);
