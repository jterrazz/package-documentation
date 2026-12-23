import { slugger } from './slug.js';

export type Heading = { level: number; line: number; slug: string; text: string };

const ATX = /^ {0,3}(?<hashes>#{1,6})[ \t]+(?<title>.*?)(?:[ \t]+#+)?[ \t]*$/u;

const UNDERLINE = /^ {0,3}(?<mark>=+|-+)[ \t]*$/u;

const TITLE_LINE = /^ {0,3}(?![-*+>|<] ?|\d+[.)] )\S/u;

const HTML_HEADING = /<h(?<level>[1-6])\b[^>]*>(?<title>.*?)<\/h\k<level>>/gisu;

type Found = Omit<Heading, 'slug'>;

function atxOf(lines: readonly string[]): Found[] {
    return lines.flatMap((line, index) => {
        const { hashes, title = '' } = ATX.exec(line)?.groups ?? {};

        return hashes === undefined ? [] : [{ level: hashes.length, line: index + 1, text: title }];
    });
}

function underlinedOf(lines: readonly string[]): Found[] {
    return lines.flatMap((line, index) => {
        const mark = UNDERLINE.exec(line)?.groups?.mark;
        const title = lines[index - 1] ?? '';
        const before = lines[index - 2] ?? '';

        return mark === undefined ||
            !TITLE_LINE.test(title) ||
            ATX.test(title) ||
            before.trim() !== ''
            ? []
            : [{ level: mark.startsWith('=') ? 1 : 2, line: index, text: title.trim() }];
    });
}

function htmlOf(text: string): Found[] {
    return [...text.matchAll(HTML_HEADING)].map(({ groups, index }) => ({
        level: Number(groups?.level),
        line: text.slice(0, index).split('\n').length,
        text: groups?.title ?? '',
    }));
}

/** The headings of a page in the order a reader meets them, each with the anchor GitHub gives it. */
export function headingsOf(text: string): Heading[] {
    const lines = text.split('\n');
    const slugOf = slugger();

    return [...atxOf(lines), ...underlinedOf(lines), ...htmlOf(text)]
        .toSorted((left, right) => left.line - right.line)
        .map((heading) => ({ ...heading, slug: slugOf(heading.text) }));
}
