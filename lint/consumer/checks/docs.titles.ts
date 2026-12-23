import type { Judged } from '../../kit/checker/judged.js';
import { isReaderPage, isReadThrough } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';
import { plainText } from '../../kit/project/slug.js';

const LIST = /^\s*(?:[-*+]|\d+[.)])\s/u;

const TABLE = /^\s*\|/u;

const HEADING = /^ {0,3}#{1,6}\s|^\s*<h[1-6]\b/iu;

const PICTURE_ONLY = /^\s*(?:!?\[[^\]]*\]\([^)]*\)[\s·|]*)+$/u;

const TAGS = /<[^>]*>/gu;

function blockNamed(line: string, page: Page, index: number): null | string {
    if (page.fences.some((fence) => fence.line === index + 1)) {
        return 'a fenced block';
    }
    if (HEADING.test(line)) {
        return 'another heading';
    }
    if (TABLE.test(line)) {
        return 'a table';
    }

    return LIST.test(line) ? 'a list' : null;
}

// outside: a README's header is laid out in HTML (a logo, a row of links, a hero picture), which GitHub shows above the first sentence.
const isLayout = (line: string): boolean => line.trim().startsWith('<') || PICTURE_ONLY.test(line);

const TITLE_UNDERLINE = /^(?:=+|-+)\s*$/u;

function firstLine({ cited, fences, path }: Page, title: number): null | number {
    const isReadme = path.endsWith('README.md');
    const opensFence = (line: number): boolean => fences.some((fence) => fence.line === line);
    // Stryker disable next-line BooleanLiteral: the title comes first, and what follows it sets this again
    let inHeader = false;
    for (const [index, text] of cited.split('\n').entries()) {
        const line = index + 1;
        const isBlank = text.trim() === '' && !opensFence(line);
        if (isBlank) {
            inHeader = false;
        } else if (line > title && !TITLE_UNDERLINE.test(text)) {
            inHeader = isReadme && (inHeader || isLayout(text));
            if (!inHeader) {
                return line;
            }
            inHeader = !PICTURE_ONLY.test(text);
        }
    }

    return null;
}

/** After the title comes a sentence: the README may show its picture first. */
export function opening(page: Page): Judged[] {
    const [title] = page.headings;
    const line = isReaderPage(page.path) && title?.level === 1 ? firstLine(page, title.line) : null;
    const block =
        line === null ? null : blockNamed(page.cited.split('\n')[line - 1] ?? '', page, line - 1);

    return line === null || block === null
        ? []
        : [
              {
                  fix: 'write one sentence under the title: what the reader has, or can do, once the page is read',
                  found: `${block} follows the title`,
                  line,
                  name: 'page-opens-with-a-sentence',
              },
          ];
}

const LINK = /\[[^\]]*\]\([^)]*\)/gu;

const saysMore = (item: string): boolean =>
    /\p{L}{2,}/u.test(item.replaceAll(LINK, ' ').replaceAll(TAGS, ' '));

/** The last section of a page read from top to bottom: where to go from here. */
export function ending(page: Page): Judged[] {
    if (!isReadThrough(page.path)) {
        return [];
    }
    const name = 'page-ends-with-next';
    const last = page.headings.findLast(({ level }) => level <= 2);
    if (last?.level !== 2 || plainText(last.text) !== 'Next') {
        return [
            {
                fix: 'end on `## Next`, with one to three links and what the reader finds behind each',
                found: `the page ends on ${last === undefined ? 'no section' : `\`${plainText(last.text)}\``}`,
                line: last?.line ?? 1,
                name,
            },
        ];
    }
    const lines = page.cited.split('\n');
    const section = lines.slice(last.line).join('\n');
    const links = [...section.matchAll(LINK)].length;
    if (links === 0 || links > 3) {
        return [
            {
                fix: 'keep one to three, the ones the reader needs now; the map lists the rest',
                found: `\`## Next\` holds ${String(links)} links`,
                line: last.line,
                name,
            },
        ];
    }
    const items = section.split(/\n(?=\s*(?:[-*+]|\d+[.)])\s)|\n\s*\n/u);
    const bare = items.filter((item) => item.match(LINK) !== null && !saysMore(item));

    return bare.length === 0
        ? []
        : [
              {
                  fix: 'write after each link what the reader finds there',
                  found: `${String(bare.length)} link(s) of \`## Next\` stand alone`,
                  line: last.line,
                  name,
              },
          ];
}
