#!/usr/bin/env node
import { runChecker, writeProjections } from '@jterrazz/typescript/rules';
import type { Contribution } from '@jterrazz/typescript/rules';
import process from 'node:process';

import { cataloguePages } from './catalogue/pages.js';

const chapters: Contribution = {
    commands: {
        chapters: async () => () => {
            writeProjections(cataloguePages(process.cwd()));

            return 0;
        },
    },
    passes: {},
};

export default chapters;

if (import.meta.main) {
    await runChecker(chapters);
}
