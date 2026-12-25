import type { DocsTree } from '../../kit/project/docs-tree.js';
import { CONSTITUTION, localPathsOf, readPage } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';
import { plainText } from '../../kit/project/slug.js';
import type { Report } from './docs.report.js';
import { wordsIn } from './docs.words.js';

const SHAPE = 'constitution-keeps-its-shape';

const WORD_LIMIT = 700;

const WHY = 'Why it exists';

const NEVER_EMPTY: readonly string[] = ['What I expect', 'What I refuse'];

const HOLDING_ARTICLES: readonly string[] = [...NEVER_EMPTY, 'Where it goes', 'Where it stops'];

const SECTIONS: readonly string[] = [WHY, ...HOLDING_ARTICLES];

const isOpening = (text: string): boolean =>
    /^What I, the maintainer, expect of (?:(?!\. )\S| (?=\S))+\. Only I change this page: an agent may question it, never edit it\. When the code disagrees with it, the code is wrong\.$/u.test(
        text,
    );

// invariant: an article sits at the margin; an indented item is a detail of the one above it.
const opensItem = (line: string): boolean => /^(?:[-*+]|\d+[.)])\s/u.test(line);

const opensOnBoldName = (text: string): boolean => /^\*\*[^*]+\*\*/u.test(text);

// outside: the formatter of the toolchain writes this emphasis with underscores.
const endsOnMark = (text: string): boolean => /(?<mark>[*_])To confirm\.\k<mark>$/u.test(text);

const titled = (title: string): string => `\`## ${title}\``;

type Article = { line: number; number: number | undefined; text: string };

type Section = { articles: Article[]; line: number; title: string };

type Say = (found: string, askedOfTheMaintainer: string, line?: number) => void;

const flat = (lines: readonly string[]): string => lines.join(' ').replaceAll(/\s+/gu, ' ').trim();

function articlesOf(lines: readonly string[], start: number): Article[] {
    const opened = [...lines.keys()].filter((index) => opensItem(lines[index] ?? ''));

    return opened.map((at, index) => {
        const [mark = '', ...words] = flat(lines.slice(at, opened[index + 1])).split(' ');
        const number = Number.parseInt(mark, 10);

        return {
            line: start + at + 1,
            number: Number.isNaN(number) ? undefined : number,
            text: words.join(' '),
        };
    });
}

function sectionsOf({ cited, headings }: Page): Section[] {
    const lines = cited.split('\n');
    const own = headings.filter(({ level }) => level <= 2);

    return own.flatMap(({ level, line, text }, index) => {
        const next = own[index + 1];
        const held = lines.slice(line, next === undefined ? undefined : next.line - 1);

        return level === 2
            ? [{ articles: articlesOf(held, line), line, title: plainText(text) }]
            : [];
    });
}

function auditOpening(say: Say, { cited, headings }: Page, isMarked: boolean): void {
    const [title, next] = headings;
    if (title?.level !== 1) {
        say('the page has no title', 'open it on `# Constitution`');

        return;
    }
    if (plainText(title.text) !== 'Constitution') {
        say(
            `the page is titled \`${plainText(title.text)}\``,
            'title it `# Constitution`',
            title.line,
        );
    }
    const meaning =
        'An article marked _To confirm_ was understood from the project, and waits for my word.';
    const opening = flat(
        cited.split('\n').slice(title.line, next === undefined ? undefined : next.line - 1),
    ).replaceAll('*To confirm*', '_To confirm_');
    const isTold = opening.endsWith(` ${meaning}`);
    if (!isOpening(isTold ? opening.slice(0, -meaning.length - 1) : opening)) {
        say(
            'the opening sentences are not the ones every constitution shares',
            'write under the title: What I, the maintainer, expect of <project>. Only I change this page: an agent may question it, never edit it. When the code disagrees with it, the code is wrong.',
            title.line,
        );
    } else if (isMarked && !isTold) {
        say(
            'an article is marked `To confirm`, and the opening never says what the mark means',
            `add a paragraph under the opening: ${meaning}`,
            title.line,
        );
    }
}

function auditSections(say: Say, sections: readonly Section[]): void {
    const order = `keep ${SECTIONS.map((title) => titled(title)).join(', ')}, in that order`;
    const seen = new Set<string>();
    let last = WHY;
    for (const { line, title } of sections) {
        if (!SECTIONS.includes(title)) {
            say(`${titled(title)} is no section of a constitution`, order, line);
        } else if (seen.has(title)) {
            say(`${titled(title)} is written twice`, order, line);
        } else if (SECTIONS.indexOf(title) < SECTIONS.indexOf(last)) {
            say(`${titled(title)} comes after ${titled(last)}`, order, line);
        } else {
            last = title;
        }
        seen.add(title);
    }
    for (const title of SECTIONS.filter((name) => !seen.has(name))) {
        say(`no section is titled ${titled(title)}`, order);
    }
}

function auditArticles(say: Say, sections: readonly Section[]): void {
    let previous = 0;
    for (const { articles, line: start, title } of sections) {
        if (articles.length === 0 && NEVER_EMPTY.includes(title)) {
            say(`${titled(title)} holds no article`, 'write one at least', start);
        }
        for (const { line, number, text } of articles) {
            if (number === undefined) {
                say(
                    `an article of ${titled(title)} has no number`,
                    'number it, from the last article before it',
                    line,
                );
                continue;
            }
            if (number !== previous + 1) {
                say(
                    `article ${String(number)} comes where ${String(previous + 1)} is due`,
                    'number the articles from 1 through the whole page, with no gap and no repeat',
                    line,
                );
            }
            previous = number;
            if (!opensOnBoldName(text)) {
                say(
                    `article ${String(number)} opens on no bold name`,
                    'open it on its name: `**Name of the article.**`',
                    line,
                );
            }
        }
    }
}

function auditShape(report: Report, page: Page): void {
    const say: Say = (found, gesture, line) => {
        report(
            SHAPE,
            { ...(line === undefined ? {} : { line }), path: CONSTITUTION },
            { fix: `ask the maintainer to ${gesture}`, found },
        );
    };
    const sections = sectionsOf(page);
    const ruled = sections.filter(({ title }) => HOLDING_ARTICLES.includes(title));
    const isMarked = ruled.some(({ articles }) => articles.some(({ text }) => endsOnMark(text)));

    auditOpening(say, page, isMarked);
    auditSections(say, sections);
    auditArticles(say, ruled);

    const words = wordsIn(page);
    if (words > WORD_LIMIT) {
        say(
            `the page runs ${String(words)} words, over the limit of ${String(WORD_LIMIT)}`,
            'keep what they would refuse a change for, and leave the rest to the manual',
        );
    }
}

/** Holds a repository to the page only its maintainer writes, and its brief to the way there. */
export function auditConstitution(report: Report, { brief, pages }: DocsTree): void {
    const text = pages[CONSTITUTION];
    if (text === undefined) {
        report(
            'constitution-present',
            { path: CONSTITUTION },
            {
                fix: 'ask the maintainer to write it, or to correct a draft, from the constitution template of @jterrazz/documentation',
                found: `${CONSTITUTION} is missing`,
            },
        );
    } else {
        auditShape(report, readPage(CONSTITUTION, text));
    }
    // invariant: a missing brief is `brief-routes-to-the-map`'s to name, where one is owed.
    // Stryker disable next-line StringLiteral: a page's links are read the same whatever its name
    const links = brief === null ? null : localPathsOf(readPage('CLAUDE.md', brief));
    if (links?.includes(CONSTITUTION) === false) {
        report(
            'brief-routes-to-the-constitution',
            { path: 'CLAUDE.md' },
            {
                fix: `link ${CONSTITUTION} from CLAUDE.md, as the page an agent follows and never edits`,
                found: `CLAUDE.md does not link ${CONSTITUTION}`,
            },
        );
    }
}
