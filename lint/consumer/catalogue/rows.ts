import type { RuleDocs } from '@jterrazz/typescript/rules';

import MANIFEST from './manifest.json' with { type: 'json' };

/** What a rule is about, in the order the reference page lists them. */
export const FAMILIES = Object.freeze({
    manual: 'The shape of the manual',
    hierarchy: 'The shape of a page',
    links: 'Links',
    pictures: 'Pictures',
    schemas: 'Schemas',
    words: 'Words',
    decisions: 'Decisions',
    skills: 'Skills',
    privacy: 'Privacy',
});

export type Family = keyof typeof FAMILIES;

/** One rule: what it asks, and the reason a reader gives for it. */
export type Row = RuleDocs & { family: Family; why: string };

const isFamily = (value: string): value is Family => Object.hasOwn(FAMILIES, value);

function rowOf(entry: (typeof MANIFEST)[number]): Row {
    const { family } = entry;
    if (!isFamily(family)) {
        throw new Error(
            `lint/consumer/catalogue/manifest.json files ${entry.name} under no known family: ${family}`,
        );
    }

    return { ...entry, audience: 'consumer', family, fix: '' };
}

export const ROWS: readonly Row[] = MANIFEST.map((entry) => rowOf(entry)).toSorted((left, right) =>
    left.name.localeCompare(right.name),
);

/** The name every rule's id opens on, and the section of `.studio/baseline.json` its debt is held in. */
export const SECTION = 'docs';
