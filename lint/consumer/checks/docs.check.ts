import { defineCheck, rowNamed } from '@jterrazz/typescript/rules';
import type { DefinedCheck } from '@jterrazz/typescript/rules';

import { ROWS, RULES_PAGE, SECTION } from '../catalogue/rows.js';
import type { Row } from '../catalogue/rows.js';

/** The check of one rule, which writes its four-part message. */
export const checkNamed = (name: string): DefinedCheck<Row> =>
    defineCheck({
        docs: rowNamed(ROWS, name),
        namespace: SECTION,
        read: `${RULES_PAGE}#${name}`,
    });
