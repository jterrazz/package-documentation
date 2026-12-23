import { describe, expect, test } from 'vitest';

import { auditDocs } from '../docs.js';
import { foundIn, manual } from './docs.manual.fixtures.js';

const readme = (...titles: string[]): string =>
    `# A\n\n${titles.map((title) => `## ${title}\n`).join('\n')}\n[Map](./docs/README.md)\n`;

const found = (text: string): string[] => foundIn(manual({ pages: { 'README.md': text } }));

describe('docs.readme', () => {
    test('auditReadme: asks for the four answers of a newcomer', () => {
        // Given - a README with other sections, and one that installs rather than tries
        const answers = [
            found(readme('Usage', 'Why it exists')),
            found(readme('Why it exists', 'How it works', 'Install', 'License', 'Find your way')),
        ];

        // Then - each missing answer is a finding of its own
        expect(answers).toStrictEqual([
            [
                'readme-answers-the-newcomer: no section says how it works',
                'readme-answers-the-newcomer: no section says how to try it',
                'readme-answers-the-newcomer: no section says where to go next',
            ],
            [],
        ]);
    });

    test('auditReadme: asks for them in the order they are asked', () => {
        // Given - the reason after the trial
        const text = readme('How it works', 'Try it', 'Why it exists', 'Find your way');

        // Then - what comes too early is named
        expect(found(text)).toStrictEqual([
            'readme-answers-the-newcomer: `## How it works` comes before the question it follows',
            'readme-answers-the-newcomer: `## Try it` comes before the question it follows',
        ]);
    });

    test('auditReadme: asks for the README and its link to the map', () => {
        // Given - no README, then one that links no map
        const tree = manual();
        const { 'README.md': _, ...pages } = tree.pages;
        const text = '# A\n\n## Why it exists\n## How it works\n## Try it\n## Find your way\n';

        // Then - each is one finding
        expect([foundIn({ ...tree, pages }), found(text)]).toStrictEqual([
            ['readme-answers-the-newcomer: README.md is missing'],
            ['readme-answers-the-newcomer: no link leads to the map of the manual'],
        ]);
    });

    test('auditReadme: reads sections alone, and a link to the folder of the manual as one to its map', () => {
        // Given - the answers under smaller titles, then a README linking `docs/`
        const titles = ['Why it exists', 'How it works', 'Try it', 'Find your way'];
        const answers = [
            found(
                `# A\n\n${titles.map((title) => `### ${title}`).join('\n')}\n[Map](docs/README.md)`,
            ),
            ...['docs/', 'docs', 'docs./', 'a./docs'].map((target) =>
                found(`# A\n${titles.map((title) => `## ${title}`).join('\n')}\n[Map](${target})`),
            ),
        ];

        // Then - four answers missing, two that hold, and two that link something else
        expect(answers.map((lines) => lines.length)).toStrictEqual([4, 0, 0, 1, 1]);
    });

    test('auditReadme: says what to copy when there is none', () => {
        // Given - a repository with no README
        const tree = manual();
        const { 'README.md': _, ...pages } = tree.pages;
        const [violation] = auditDocs({ ...tree, pages });

        // Then - the template
        expect(violation?.message).toContain(
            'fix: copy the README template of @jterrazz/documentation, and answer its four questions · read:',
        );
    });
});
