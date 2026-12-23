import type { Finding, Located, Teaching } from '@jterrazz/typescript/rules';

import { manualAt } from '../../kit/project/manual.js';
import { ROWS, SECTION } from '../catalogue/rows.js';

type NamedCheck = { finding: (at: Located, teaching: Teaching) => Finding };

/** The check of one rule, which writes its four-part message. */
// invariant: the kit lends its types alone: the package's main entry reaches this module, and a program that audits a manual should not carry a toolchain for it.
export function checkNamed(name: string): NamedCheck {
    const row = ROWS.find((entry) => entry.name === name);
    if (row === undefined) {
        throw new Error(`lint/consumer/catalogue/manifest.json holds no rule named ${name}`);
    }
    const read = manualAt(`reference/rules.md#${name}`);

    return {
        finding: (at, { fix, found }) => ({
            ...at,
            message: `found: ${found} · why: ${row.why} · fix: ${fix} · read: ${read}`,
            rule: `${SECTION}/${name}`,
        }),
    };
}
