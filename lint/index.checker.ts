import { recordHeld } from '@jterrazz/typescript/rules';
import type { Contribution } from '@jterrazz/typescript/rules';

import { SECTION } from './consumer/catalogue/rows.js';
import { docsPass } from './consumer/checks/docs.pass.js';

const contribution: Contribution = {
    commands: { baseline: async () => recordHeld },
    held: {
        lower: 'typescript fix',
        passes: [SECTION],
        read: 'docs/guides/adopt.md#record-the-debt',
        record: 'typescript baseline',
        section: SECTION,
        summarised: true,
    },
    passes: { [SECTION]: async () => docsPass },
};

export default contribution;
