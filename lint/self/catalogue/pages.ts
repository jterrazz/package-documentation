import { anchor, cell, markdownTable } from '@jterrazz/typescript/rules';
import type { Projection } from '@jterrazz/typescript/rules';
import { join } from 'node:path';

import { FAMILIES, ROWS } from '../../consumer/catalogue/rows.js';

const MARKERS = {
    end: '<!-- /GENERATED:rules -->',
    start: '<!-- GENERATED:rules -->',
};

/** Every rule under its family: its name, what it asks and why. */
export function rulesTable(): string {
    return Object.entries(FAMILIES)
        .map(([family, title]) => {
            const rows = ROWS.filter((row) => row.family === family).map(
                ({ name, sentence, why }) => [
                    `${anchor(name)}\`${name}\``,
                    cell(sentence),
                    cell(`${why.charAt(0).toUpperCase()}${why.slice(1)}.`),
                ],
            );

            return `## ${title}\n\n${markdownTable(['Rule', 'What it asks', 'Why'], rows)}`;
        })
        .join('\n\n');
}

export const cataloguePages = (root: string): Projection[] => [
    { markers: MARKERS, page: join(root, 'docs/reference/rules.md'), render: rulesTable },
];
