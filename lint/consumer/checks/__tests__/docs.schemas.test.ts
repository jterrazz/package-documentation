import { describe, expect, test } from 'vitest';

import { mermaid, schemas } from '../docs.schemas.js';
import { foundBy } from './docs.page.fixtures.js';

const fence = (language: string, ...body: string[]): string[] => [
    `\`\`\`${language}`,
    ...body,
    '```',
];

const DOTS = '.'.repeat(39);

describe('docs.schemas', () => {
    test('schemas: finds a drawing wider than forty columns, at its widest line', () => {
        // Given - drawings over and at the limit, and wide text that is no drawing
        const page = [
            ...fence('text', '│', `│${DOTS}.`),
            ...fence('', '↓', `${DOTS}..`),
            ...fence('text', `│${DOTS}`),
            ...fence('text', `Preview → ${DOTS}`),
            ...fence('sh', `│${DOTS}...`),
        ];

        // Then - the two that leave the screen
        expect([foundBy(schemas, page), foundBy(schemas, page, 'skills/a/SKILL.md')]).toStrictEqual(
            [
                [
                    '3 schema-fits-a-phone: a schema is 41 columns wide',
                    '7 schema-fits-a-phone: a schema is 41 columns wide',
                ],
                [],
            ],
        );
    });

    test('mermaid: finds the diagram, wherever the page sits', () => {
        // Given - a diagram in a brief
        const page = ['Text.', '', ...fence('mermaid', 'graph TD')];

        // Then - it is named at its fence
        expect(foundBy(mermaid, page, 'CLAUDE.md')).toStrictEqual([
            '3 no-mermaid: the page holds a Mermaid diagram',
        ]);
    });

    test('schemas: counts what is drawn, never the spaces after it', () => {
        // Given - a drawing of forty columns followed by spaces, then one pushed right
        const page = [...fence('text', `│${DOTS}    `), ...fence('text', `  │${DOTS}`)];

        // Then - only the second leaves the screen
        expect(foundBy(schemas, page)).toStrictEqual([
            '5 schema-fits-a-phone: a schema is 42 columns wide',
        ]);
    });
});
