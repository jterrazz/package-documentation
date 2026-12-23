import type { DocsTree } from '../../kit/project/docs-tree.js';
import { localTarget } from '../../kit/project/links.js';
import { readPage } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';
import { plainText } from '../../kit/project/slug.js';
import type { Report } from './docs.report.js';

type Question = { asks: string; titles: readonly string[] };

const QUESTIONS: readonly Question[] = [
    { asks: 'why this exists', titles: ['Why it exists'] },
    { asks: 'how it works', titles: ['How it works'] },
    { asks: 'how to try it', titles: ['Try it', 'Install'] },
    { asks: 'where to go next', titles: ['Find your way'] },
];

const named = (titles: readonly string[]): string =>
    titles.map((title) => `\`## ${title}\``).join(' or ');

const NAME = 'readme-answers-the-newcomer';

const leadsToTheMap = ({ links }: Page): boolean =>
    links
        .map(({ target }) => localTarget(target)?.path.replace(/^\.\//u, ''))
        .some((target) => target === 'docs/README.md' || target === 'docs/' || target === 'docs');

/** Holds the root README to the four questions a visitor asks, in their order, and to the way to the manual when there is one. */
export function auditReadme(report: Report, { files, pages }: DocsTree): void {
    const path = 'README.md';
    const text = pages[path];
    if (text === undefined) {
        report(
            NAME,
            { path },
            {
                fix: 'copy the README template of @jterrazz/documentation, and answer its four questions',
                found: 'README.md is missing',
            },
        );

        return;
    }
    const page = readPage(path, text);
    const sections = page.headings.filter(({ level }) => level === 2);
    let after = 0;

    for (const { asks, titles } of QUESTIONS) {
        const section = sections.find(({ text: title }) => titles.includes(plainText(title)));
        // Stryker disable next-line EqualityOperator: two titles never share a line
        const isEarly = section !== undefined && section.line < after;
        if (section === undefined) {
            report(
                NAME,
                { path },
                { fix: `add ${named(titles)}`, found: `no section says ${asks}` },
            );
        } else if (isEarly) {
            report(
                NAME,
                { line: section.line, path },
                {
                    fix: `order them ${QUESTIONS.map((question) => named(question.titles)).join(', ')}`,
                    found: `\`## ${plainText(section.text)}\` comes before the question it follows`,
                },
            );
        } else {
            after = section.line;
        }
    }

    if (files.includes('docs/') && !leadsToTheMap(page)) {
        report(
            NAME,
            { path },
            {
                fix: 'link docs/README.md from `## Find your way`',
                found: 'no link leads to the map of the manual',
            },
        );
    }
}
