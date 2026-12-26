import { describe, expect, test } from 'vitest';

import { readPage } from '../../../kit/project/page.js';
import { anchorsIn } from '../docs.links.js';
import { frontmatter, namedPages, unlinkedReferences } from '../docs.skills.js';
import { foundBy } from './docs.page.fixtures.js';

const SKILL = 'skills/pack/SKILL.md';

describe('docs.skills', () => {
    test('frontmatter: a skill an installer can read states a name and a description', () => {
        // Given - each way it cannot, and one it can
        const skills = [
            '# Pack',
            '---\nname: pack\ndescription: Use when: packing\n---\n',
            '---\nname: ""\n---\n',
            '---\nname: pack\ndescription: "Use when: packing"\n---\n',
        ].map((text) => foundBy(frontmatter, text, SKILL));

        // Then - each says what to repair, and a page that is no skill owes nothing
        expect([...skills, foundBy(frontmatter, '# A', 'skills/pack/notes.md')]).toStrictEqual([
            ['1 skill-frontmatter-reads: the page opens on no frontmatter between two `---` lines'],
            [
                '3 skill-frontmatter-reads: the frontmatter is no YAML: Nested mappings are not allowed in compact mappings',
            ],
            ['1 skill-frontmatter-reads: the frontmatter states no `name` and no `description`'],
            [],
            [],
        ]);
    });

    test('namedPages: a page a skill names is one its package holds, another repository named first aside', () => {
        // Given - a package holding one page
        const rule = namedPages((path) => path === 'packages/a/docs/guides/pack.md');
        const text =
            'Read docs/guides/pack.md, then docs/guides/gone.md.\nSee `other-repo` `docs/start/x.md` and x/docs/start/y.md.';

        // Then - the page that is not there, and nothing outside a skill
        expect([
            foundBy(rule, text, 'packages/a/skills/pack/SKILL.md'),
            foundBy(rule, text, 'packages/a/README.md'),
        ]).toStrictEqual([
            [
                '1 page-reference-resolves: the skill names docs/guides/gone.md, which the package does not hold',
            ],
            [],
        ]);
    });

    test('namedPages: an unscoped package gives the reader a repair for a lost heading', () => {
        // Given - the chapter ships but the section was renamed.
        const page = readPage('docs/guides/edit.md', '# Edit\n\n## Move a page');
        const rule = namedPages(() => true, { anchors: anchorsIn([page]), name: 'handbook' });

        // Then - the repair points to the chapter that still exists.
        expect(rule(readPage(SKILL, 'See `handbook/docs/guides/edit.md#rename`.'))).toStrictEqual([
            {
                fix: 'copy the anchor from the heading it names, or link the page alone',
                found: '#rename names no heading of docs/guides/edit.md',
                line: 1,
                name: 'link-anchor-resolves',
            },
        ]);
    });

    test('namedPages: a skill can still find the chapter and heading after installation', () => {
        // Given - the package owns one guide, with two headings and an HTML id.
        const guide = readPage(
            'docs/guides/pack.md',
            '# Pack\n\n## First step\n\n<a id="more"></a>',
        );
        const rule = namedPages(() => false, {
            anchors: anchorsIn([guide]),
            name: '@demo/pack',
        });
        const text = [
            'Read `@demo/pack/docs/guides/pack.md#first-step` and `@demo/pack/docs/guides/pack.md#more`.',
            'Then `@demo/pack/docs/guides/gone.md#absent`.',
            'Finally `@demo/pack/docs/guides/pack.md#lost`.',
            'Map: `@demo/pack/docs/README.md`.',
            'Or the entire guide, `@demo/pack/docs/guides/pack.md`.',
        ];

        // Then - a missing page gets one repair, a missing heading another.
        expect(foundBy(rule, text, SKILL)).toStrictEqual([
            '2 page-reference-resolves: the skill names docs/guides/gone.md, which the package does not hold',
            '3 link-anchor-resolves: #lost names no heading of docs/guides/pack.md',
            '4 page-reference-resolves: the skill names docs/README.md, which the package does not hold',
        ]);
    });

    test('namedPages: only the owning package judges a portable path in a skill', () => {
        // Given - an example, a foreign package and paths outside the manual.
        const rule = namedPages(() => false, { anchors: anchorsIn([]), name: '@demo/pack' });
        const own = '`@demo/pack/docs/guides/missing.md`';
        const text = [
            '~~~md',
            own,
            '~~~',
            '`@other/pack/docs/guides/missing.md`',
            '`@demo/pack/docs/../outside.md`',
            '`/other/@demo/pack/docs/guides/missing.md`',
        ];

        // Then - none is a reference this package can judge.
        expect([
            foundBy(rule, text, SKILL),
            foundBy(rule, own, 'README.md'),
            foundBy(
                namedPages(() => false),
                own,
                SKILL,
            ),
        ]).toStrictEqual([[], [], []]);
    });

    test('unlinkedReferences: a reference no line of its skill links is named at the skill', () => {
        // Given - a skill linking one of its two references, and a reference with no skill
        const pages = [
            [SKILL, 'See [sizes](references/sizes.md).'],
            ['skills/pack/references/sizes.md', ''],
            ['skills/pack/references/lost.md', ''],
            ['skills/none/references/a.md', ''],
        ].map(([path = '', text = '']) => readPage(path, text));

        // Then - the lost one
        expect(
            unlinkedReferences(pages).map(({ judged, path }) => [path, judged.name, judged.found]),
        ).toStrictEqual([
            [SKILL, 'skill-links-its-references', 'no line links references/lost.md'],
        ]);
    });

    test('frontmatter: names the line that does not parse, and reads spaces as nothing said', () => {
        // Given - a mistake on the third line of the file, and a blank description
        const skills = [
            '---\nname: a: b\ndescription: ok\nlicense: MIT\n---\n',
            '---\nname: pack\ndescription: "  "\n---\n',
        ].map((text) => foundBy(frontmatter, text, SKILL));

        // Then - the line, and the word that is missing
        expect(skills).toStrictEqual([
            [
                '2 skill-frontmatter-reads: the frontmatter is no YAML: Nested mappings are not allowed in compact mappings',
            ],
            ['1 skill-frontmatter-reads: the frontmatter states no `description`'],
        ]);
    });
});
