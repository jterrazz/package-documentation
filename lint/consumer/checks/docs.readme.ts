import { localTarget } from '../../kit/project/links.js';
import { readPage } from '../../kit/project/page.js';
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

/** Holds the root README to the four questions a visitor asks, in their order. */
export function auditReadme(report: Report, text: string | undefined): void {
    const path = 'README.md';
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

    const targets = page.links.map(({ target }) => localTarget(target)?.path.replace(/^\.\//u, ''));
    if (
        !targets.some(
            (target) => target === 'docs/README.md' || target === 'docs/' || target === 'docs',
        )
    ) {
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
