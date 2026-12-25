import { describe, expect, test } from 'vitest';

import { pagesIn } from '../scope.js';

const DOCUMENTATION = [
    'CONSTITUTION.md',
    'README.md',
    'apps/web/README.md',
    'CLAUDE.md',
    'apps/web/AGENTS.md',
    'docs/README.md',
    'docs/agents/a.md',
    'docs/decisions/_template.md',
    'docs/_assets/README.md',
    'skills/pack/SKILL.md',
    '.claude/skills/pack/references/sizes.md',
];

const OTHERS = [
    'articles/one.md',
    'research/notes.md',
    'content/docs/a.md',
    'CHANGELOG.md',
    'README.mdx',
    'docs/a.ts',
    'docs/_drafts/a.md',
    '_archive/README.md',
    'vendor/tool/README.md',
    'packages/a/vendor/CLAUDE.md',
    'skills/notes.md',
    'MY-README.md',
    'apps/web/CONSTITUTION.md',
    'docs/_drafts/CONSTITUTION.md',
    'MY-CONSTITUTION.md',
];

describe('scope', () => {
    test('pagesIn: keeps the READMEs, the manual, the briefs and the skills, wherever each sits', () => {
        // Given - pages a repository documents itself with, among other Markdown and files
        // Then - the documentation alone
        expect(pagesIn([...DOCUMENTATION, ...OTHERS], [])).toStrictEqual(DOCUMENTATION);
    });

    test('pagesIn: adds the pages a setting names, a set-aside folder only when it is named itself', () => {
        // Given - a wiki with a private folder, and globs that name one, both or a file that is no page
        const wiki = [
            'home/a.md',
            'home/x/b.md',
            'home/_all/c.md',
            'home/vendor/d.md',
            'home/e.ts',
        ];

        // Then - what the globs say, and no more
        expect(
            [['home/**'], ['home/_all/**'], ['home/*.md'], ['home/vendor/**']].map((globs) =>
                pagesIn(wiki, globs),
            ),
        ).toStrictEqual([
            ['home/a.md', 'home/x/b.md'],
            ['home/_all/c.md'],
            ['home/a.md'],
            ['home/vendor/d.md'],
        ]);
    });
});
