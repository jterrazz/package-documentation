import { posix } from 'node:path';
import { parseDocument } from 'yaml';

import type { Judged } from '../../kit/checker/judged.js';
import { positionAt } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';
import type { Ground } from './docs.links.js';

const SKILL_ENTRY = /(?:^|\/)skills\/[^/]+\/SKILL\.md$/u;

const FRONTMATTER = /^---\n(?<yaml>[\s\S]*?)\n---(?:\n|$)/u;

const PARSER_POSITION = / at line [\s\S]*/u;

const STATED = ['name', 'description'] as const;

const stated = (value: unknown): boolean => typeof value === 'string' && value.trim() !== '';

/** Whether an installer can read the skill: its frontmatter parses, and states its name and description. */
export function frontmatter({ path, text }: Page): Judged[] {
    if (!SKILL_ENTRY.test(path)) {
        return [];
    }
    const name = 'skill-frontmatter-reads';
    const yaml = FRONTMATTER.exec(text)?.groups?.yaml;
    if (yaml === undefined) {
        return [
            {
                fix: 'open it on a frontmatter that states its `name` and its `description`',
                found: 'the page opens on no frontmatter between two `---` lines',
                line: 1,
                name,
            },
        ];
    }
    const document = parseDocument(yaml);
    const [error] = document.errors;
    if (error !== undefined) {
        return [
            {
                fix: 'quote a value that holds `: ` or opens on a YAML indicator (`description: "Use when: ..."`)',
                found: `the frontmatter is no YAML: ${error.message.replace(PARSER_POSITION, '')}`,
                line: yaml.slice(0, error.pos[0]).split('\n').length + 1,
                name,
            },
        ];
    }
    const missing = STATED.filter((key) => !stated(document.get(key)));

    return missing.length === 0
        ? []
        : [
              {
                  fix: 'give it a `name` and a `description`, each a string that says something',
                  found: `the frontmatter states no ${missing.map((key) => `\`${key}\``).join(' and no ')}`,
                  line: 1,
                  name,
              },
          ];
}

const SKILL_PAGE = /^(?<root>(?:.*\/)?)skills\/[^/]+\/.+\.md$/u;

const NAMED_PAGE = /(?<![\w/.-])docs\/(?:start|guides|concepts|reference)\/[a-z\d-]+\.md/gu;

// invariant: a page named by a code span qualified with another repository's name (`package-typescript` `docs/reference/x.md`) is that repository's to resolve.
const QUALIFIED = /`@?[\w.-]+(?:\/[\w.-]+)?`\s+`$/u;

// invariant: a package-qualified chapter is relative to that package's root after installation.
// invariant: read only the collected pages, without resolving a package or following a path on disk.
const PORTABLE =
    /`(?<owner>(?:@[\w.-]+\/)?[\w.-]+)\/(?<file>docs\/(?:README|(?:start|guides|concepts|reference)\/[a-z\d-]+)\.md)(?:#(?<anchor>[^`\s]+))?`/gu;

type Manual = { anchors: Ground['anchors']; name: string | undefined };

const missing = (file: string, line: number): Judged => ({
    fix: 'name a page the package holds, or write the page',
    found: `the skill names ${file}, which the package does not hold`,
    line,
    name: 'page-reference-resolves',
});

/** The manual pages a skill names and its package does not hold. */
export function namedPages(
    exists: (path: string) => boolean,
    manual?: Manual,
): (page: Page) => Judged[] {
    return ({ cited, path }) => {
        const root = SKILL_PAGE.exec(path)?.groups?.root;
        if (root === undefined) {
            return [];
        }
        const findings = [...cited.matchAll(NAMED_PAGE)]
            .filter(
                ({ 0: named, index }) =>
                    !QUALIFIED.test(cited.slice(0, index)) && !exists(posix.join(root, named)),
            )
            .map(({ 0: named, index }) => missing(named, positionAt(cited, index).line));

        for (const { groups = {}, index } of cited.matchAll(PORTABLE)) {
            const { owner, file, anchor } = groups;
            if (manual === undefined || owner !== manual.name || file === undefined) {
                continue;
            }
            const anchors = manual.anchors(file);
            const { line } = positionAt(cited, index);
            if (anchors === null) {
                findings.push(missing(file, line));
            } else if (anchor !== undefined && !anchors.has(anchor)) {
                findings.push({
                    fix: 'copy the anchor from the heading it names, or link the page alone',
                    found: `#${anchor} names no heading of ${file}`,
                    line,
                    name: 'link-anchor-resolves',
                });
            }
        }
        return findings;
    };
}

const REFERENCE = /^(?<skill>(?:.*\/)?skills\/[^/]+)\/references\/(?<page>[^/]+\.md)$/u;

/** The references of each skill its `SKILL.md` never links. */
export function unlinkedReferences(pages: readonly Page[]): { judged: Judged; path: string }[] {
    return pages.flatMap(({ path }) => {
        const reference = REFERENCE.exec(path)?.groups;
        const entry = pages.find((one) => one.path === `${String(reference?.skill)}/SKILL.md`);
        const page = `references/${String(reference?.page)}`;

        return entry === undefined || entry.text.includes(page)
            ? []
            : [
                  {
                      judged: {
                          fix: 'link it where the skill needs it, or delete it',
                          found: `no line links ${page}`,
                          name: 'skill-links-its-references',
                      },
                      path: entry.path,
                  },
              ];
    });
}
