import { describe, expect, test } from 'vitest';

import { readPage } from '../../../kit/project/page.js';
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
