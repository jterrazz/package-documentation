import { describe, expect, test } from 'vitest';

import { auditDocs } from '../docs.js';
import { constitution, constitutionSections, foundIn, manual } from './docs.manual.fixtures.js';

const found = (text: string): string[] =>
    foundIn(manual({ pages: { 'CONSTITUTION.md': text } })).map((line) =>
        line.replace('constitution-keeps-its-shape: ', ''),
    );

const asked = (text: string): string[] =>
    auditDocs(manual({ pages: { 'CONSTITUTION.md': text } })).map(
        ({ message }) => /fix: (?<fix>.*) · read:/u.exec(message)?.groups?.fix ?? '',
    );

const linesOf = (text: string): (number | undefined)[] =>
    auditDocs(manual({ pages: { 'CONSTITUTION.md': text } })).map((violation) =>
        'line' in violation ? Number(violation.line) : undefined,
    );

const without = (page: string, tree = manual()): ReturnType<typeof manual> => {
    const { [page]: _, ...pages } = tree.pages;

    return { ...tree, pages };
};

const MARKLESS =
    'What I, the maintainer, expect of A. Only I change this page: an agent may question it, never edit it. When the code disagrees with it, the code is wrong.';

const marked = (text: string): string =>
    constitution({
        change: { 'What I expect': `1. **It opens.** ${text}\n2. **No.** No.` },
        opening: MARKLESS,
    });

const order = (...sections: ((typeof constitutionSections)[number] | undefined)[]): string =>
    constitution({ sections: sections.filter((section) => section !== undefined) });

describe('docs.constitution', () => {
    test('auditConstitution: asks every repository for one, with code or without, with a manual or without', () => {
        // Given - code with a manual, code with none, and a README alone
        const trees = [
            without('CONSTITUTION.md'),
            without('CONSTITUTION.md', manual({ drop: ['docs/'] })),
            without('CONSTITUTION.md', manual({ brief: null, content: true, drop: ['docs/'] })),
        ];

        // Then - each is told once, beside what else it lacks
        expect(trees.map((tree) => foundIn(tree))).toStrictEqual([
            ['constitution-present: CONSTITUTION.md is missing'],
            [
                'manual-present: docs/ is missing',
                'constitution-present: CONSTITUTION.md is missing',
            ],
            ['constitution-present: CONSTITUTION.md is missing'],
        ]);
    });

    test('auditConstitution: says what each rule asks, in four parts', () => {
        // Given - no constitution, one that is empty of articles, and a brief that never links it
        const violations = [
            ...auditDocs(without('CONSTITUTION.md')),
            ...auditDocs(
                manual({
                    pages: {
                        'CONSTITUTION.md': constitution({
                            change: { 'What I refuse': 'Nothing.' },
                        }),
                    },
                }),
            ),
            ...auditDocs(manual({ brief: 'Read docs/README.md, then `CONSTITUTION.md`.' })),
        ];

        // Then - an agent is sent to the maintainer, never to the page
        expect(violations).toStrictEqual([
            {
                message:
                    'found: CONSTITUTION.md is missing · why: without it an agent guesses what the maintainer wants from the code, and takes a mistake for a wish · fix: ask the maintainer to write it, or to correct a draft, from the constitution template of @jterrazz/documentation · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#constitution-present',
                path: 'CONSTITUTION.md',
                rule: 'docs/constitution-present',
            },
            {
                line: 17,
                message:
                    'found: `## What I refuse` holds no article · why: people cite an article by its number, and a page this short is read whole before each change · fix: ask the maintainer to write one at least · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#constitution-keeps-its-shape',
                path: 'CONSTITUTION.md',
                rule: 'docs/constitution-keeps-its-shape',
            },
            {
                line: 23,
                message:
                    'found: article 4 comes where 3 is due · why: people cite an article by its number, and a page this short is read whole before each change · fix: ask the maintainer to number the articles from 1 through the whole page, with no gap and no repeat · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#constitution-keeps-its-shape',
                path: 'CONSTITUTION.md',
                rule: 'docs/constitution-keeps-its-shape',
            },
            {
                message:
                    'found: CLAUDE.md does not link CONSTITUTION.md · why: an agent reads only what its brief points to, and this page says what no agent may decide · fix: link CONSTITUTION.md from CLAUDE.md, as the page an agent follows and never edits · read: https://github.com/jterrazz/package-documentation/blob/main/docs/reference/rules.md#brief-routes-to-the-constitution',
                path: 'CLAUDE.md',
                rule: 'docs/brief-routes-to-the-constitution',
            },
        ]);
    });

    test('auditConstitution: says nothing of one that holds, however its lines are wrapped', () => {
        // Given - the shape, its opening on one line or three, a project named in backticks, and an article over two lines
        const texts = [
            constitution(),
            constitution({
                opening:
                    'What I, the maintainer, expect of\n`package.json`. Only I change this page: an agent may question it, never edit it. When the code disagrees\nwith it, the code is wrong. An article\nmarked _To confirm_ was understood from the project, and waits for my word.',
            }),
            constitution({
                change: {
                    'What I refuse':
                        '3. **A second\n   shop.** One.\n    - not even\n    - a stall',
                },
            }),
            constitution({
                change: { 'Where it goes': 'Nowhere yet.', 'Where it stops': '4. **Here.** So.' },
            }),
        ];

        // Then - nothing to ask
        expect(texts.flatMap((text) => found(text))).toStrictEqual([]);
    });

    test('auditConstitution: asks what the mark `To confirm` means as soon as one article carries it', () => {
        // Given - a page that never says it, its articles marked on their own line, inside a sentence, by the formatter, or not at all

        // Then - the marked ones, where the mark ends the article
        expect(
            [
                'At once.\n   *To confirm.*',
                'At once. _To confirm._',
                'I say *To confirm.* often.',
                'At once.',
            ].map((text) => found(marked(text))),
        ).toStrictEqual([
            ['an article is marked `To confirm`, and the opening never says what the mark means'],
            ['an article is marked `To confirm`, and the opening never says what the mark means'],
            [],
            [],
        ]);
    });

    test('auditConstitution: holds the title and the opening word for word', () => {
        // Given - another title, no title, no opening, a promise left out, and a sentence added
        const texts = [
            constitution({ title: '# Our constitution' }),
            constitution({ title: '## Constitution' }),
            constitution({ opening: '' }),
            constitution({ opening: 'What I, the maintainer, expect of A.' }),
            constitution({ opening: `Hello. ${MARKLESS}` }),
            constitution({ opening: MARKLESS.replace('of A.', 'of A. I may be wrong.') }),
            constitution({
                opening:
                    'What I, the maintainer, expect of A. Only I change this page: an agent may question it, never edit it. When the code disagrees with it, the code is wrong. Mostly.',
            }),
            '',
        ];

        // Then - each says what stands there
        expect(texts.map((text) => found(text)[0])).toStrictEqual([
            'the page is titled `Our constitution`',
            'the page has no title',
            'the opening sentences are not the ones every constitution shares',
            'the opening sentences are not the ones every constitution shares',
            'the opening sentences are not the ones every constitution shares',
            'the opening sentences are not the ones every constitution shares',
            'the opening sentences are not the ones every constitution shares',
            'the page has no title',
        ]);
    });

    test('auditConstitution: holds the five sections, in their order and with no other', () => {
        // Given - a section left out, one added, one written twice and two that swapped places
        const [why, expected, refused, goes, stops] = constitutionSections;
        const texts = [
            order(why, expected, refused, stops),
            order(why, expected, refused, goes, stops, ['Next', 'Read on.']),
            order(why, why, expected, refused, goes, stops),
            order(why, refused, expected, goes, stops),
        ];

        // Then - each is named by its title
        expect(
            texts.map((text) => found(text).filter((line) => !line.startsWith('article'))),
        ).toStrictEqual([
            ['no section is titled `## Where it goes`'],
            ['`## Next` is no section of a constitution'],
            ['`## Why it exists` is written twice'],
            ['`## What I expect` comes after `## What I refuse`'],
        ]);
    });

    test('auditConstitution: asks for one expectation and one refusal at least', () => {
        // Given - prose where the articles go, in each of the five sections
        const texts = constitutionSections.map(([title]) =>
            constitution({
                change: {
                    'What I refuse': '1. **A second shop.** One is enough.',
                    'What I expect': '',
                    'Where it goes': '',
                    'Where it stops': '',
                    [title]: 'Nothing yet.',
                },
            }),
        );

        // Then - the two that may not be empty
        expect(texts.map((text) => found(text))).toStrictEqual([
            ['`## What I expect` holds no article'],
            ['`## What I expect` holds no article'],
            ['`## What I expect` holds no article', '`## What I refuse` holds no article'],
            ['`## What I expect` holds no article'],
            ['`## What I expect` holds no article'],
        ]);
    });

    test('auditConstitution: runs the numbers through the whole page', () => {
        // Given - a section that starts again at one, a gap, a page that opens on two, and a bullet
        const texts = [
            constitution({ change: { 'What I refuse': '1. **A second shop.** One is enough.' } }),
            constitution({
                change: {
                    'Where it goes': '5. **Abroad.** One day.',
                    'Where it stops': '6) **Here.** So.',
                },
            }),
            constitution({ change: { 'What I expect': '2. **It opens.** At once.' } }),
            constitution({
                change: {
                    'Where it goes': '- **Abroad.** One day.',
                    'Where it stops': '4. **Here.** So.',
                },
            }),
        ];

        // Then - the first number that breaks the run is named, and not those that follow it
        expect(texts.map((text) => found(text))).toStrictEqual([
            ['article 1 comes where 3 is due', 'article 4 comes where 2 is due'],
            ['article 5 comes where 4 is due'],
            ['article 2 comes where 1 is due'],
            ['an article of `## Where it goes` has no number'],
        ]);
    });

    test('auditConstitution: counts past nine', () => {
        // Given - eleven expectations, and what follows them
        const expected = Array.from(
            { length: 11 },
            (_, index) => `${String(index + 1)}. **It opens.** So.`,
        );
        const text = constitution({
            change: {
                'What I expect': expected.join('\n'),
                'What I refuse': '12. **No.** No.',
                'Where it goes': '13. **Abroad.** One day.',
                'Where it stops': '14. **Here.** So. So 15 is due.',
            },
        });

        // Then - the run holds, and one number less breaks it
        expect([found(text), found(text.replace('11. ', '10. '))]).toStrictEqual([
            [],
            ['article 10 comes where 11 is due', 'article 12 comes where 11 is due'],
        ]);
    });

    test('auditConstitution: asks each article for its bold name', () => {
        // Given - a name left out, one in italics and one that comes late
        const text = constitution({
            change: {
                'What I expect': '1. It opens.\n2. *It closes.* At night.\n3. It **sells.**',
                'What I refuse': '4. **No.** No.',
                'Where it goes': '',
                'Where it stops': '',
            },
        });

        // Then - each by its number and on its line
        expect([found(text), linesOf(text)]).toStrictEqual([
            [
                'article 1 opens on no bold name',
                'article 2 opens on no bold name',
                'article 3 opens on no bold name',
            ],
            [14, 15, 16],
        ]);
    });

    test('auditConstitution: reads the articles a smaller title gathers, and a mark on the last one of a section', () => {
        // Given - a gap under a `###`, then a section whose last article is marked on a page that says nothing of it
        const grouped = constitution({
            change: { 'What I expect': '1. **It opens.** So.\n\n### At night\n\n3. **No.** No.' },
        });
        const last = constitution({
            change: {
                'What I expect': '1. **It opens.** So.\n2. **It closes.** So. *To confirm.*',
            },
            opening: MARKLESS,
        });

        // Then - neither hides
        expect([found(grouped), found(last)]).toStrictEqual([
            ['article 3 comes where 2 is due', 'article 3 comes where 4 is due'],
            ['an article is marked `To confirm`, and the opening never says what the mark means'],
        ]);
    });

    test('auditConstitution: tells what to ask of the maintainer, for each thing it finds', () => {
        // Given - pages that break every part of the shape
        const texts = [
            constitution({ title: '## Constitution' }),
            constitution({ title: '# Principles' }),
            constitution({ opening: 'We like good software.' }),
            constitution({
                change: { 'What I expect': '1. **No.** No. *To confirm.*\n2. No.' },
                opening: MARKLESS,
            }),
            constitution({ change: { 'Where it stops': '- **Here.** So.' } }),
            constitution({ change: { 'Where it stops': `5. **Here.** ${'So. '.repeat(700)}` } }),
        ];
        const sections =
            'ask the maintainer to keep `## Why it exists`, `## What I expect`, `## What I refuse`, `## Where it goes`, `## Where it stops`, in that order';

        // Then - one gesture each
        expect(texts.map((text) => asked(text))).toStrictEqual([
            ['ask the maintainer to open it on `# Constitution`', sections],
            ['ask the maintainer to title it `# Constitution`'],
            [
                'ask the maintainer to write under the title: What I, the maintainer, expect of <project>. Only I change this page: an agent may question it, never edit it. When the code disagrees with it, the code is wrong.',
            ],
            [
                'ask the maintainer to add a paragraph under the opening: An article marked _To confirm_ was understood from the project, and waits for my word.',
                'ask the maintainer to open it on its name: `**Name of the article.**`',
            ],
            ['ask the maintainer to number it, from the last article before it'],
            [
                'ask the maintainer to keep what they would refuse a change for, and leave the rest to the manual',
            ],
        ]);
    });

    test('auditConstitution: stops at seven hundred words', () => {
        // Given - the same page at the limit, then one word over
        const base = constitution({ change: { 'Why it exists': '' } });
        const [over = ''] = found(`${base}${' word'.repeat(700)}`);
        const words = Number(/\d+/u.exec(over)?.[0]) - 700;
        const long = (count: number): string => `${base}${' word'.repeat(count - words)}`;

        // Then - the second alone
        expect([found(long(700)), found(long(701))]).toStrictEqual([
            [],
            ['the page runs 701 words, over the limit of 700'],
        ]);
    });

    test('auditConstitution: asks a brief for a link, and stays silent where no brief is', () => {
        // Given - a brief that says the name without linking it, one linking another page, two that link it, and none
        const briefs = [
            'docs/README.md `CONSTITUTION.md`',
            'docs/README.md [c](docs/CONSTITUTION.md)',
            'docs/README.md [c](./CONSTITUTION.md#what-i-refuse)',
            'docs/README.md [c][c]\n\n[c]: CONSTITUTION.md',
        ];
        const alone = manual({ brief: null, content: true, drop: ['docs/'] });

        // Then - the first two
        expect([
            ...briefs.map((brief) => foundIn(manual({ brief }))),
            foundIn(alone),
        ]).toStrictEqual([
            ['brief-routes-to-the-constitution: CLAUDE.md does not link CONSTITUTION.md'],
            ['brief-routes-to-the-constitution: CLAUDE.md does not link CONSTITUTION.md'],
            [],
            [],
            [],
        ]);
    });
});
