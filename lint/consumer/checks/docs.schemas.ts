import type { Judged } from '../../kit/checker/judged.js';
import { isReaderPage } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';

const PHONE_COLUMNS = 40;

// invariant: what connects from line to line is a drawing; one arrow inside a line is a sentence, as a command prints it.
const DRAWN = /[\u2502-\u257F\u2191\u2193\u25B2\u25BC]|--+>|<--+|\+--+/u;

// invariant: a fence that names a language is code, whose arrows and long lines are its own.
const TEXT: ReadonlySet<string> = new Set(['', 'plain', 'text', 'txt']);

export function mermaid({ fences }: Page): Judged[] {
    return fences
        .filter(({ language }) => language.toLowerCase() === 'mermaid')
        .map(({ line }) => ({
            fix: 'draw it as text, one idea in 40 columns, or show a picture in a light and a dark version',
            found: 'the page holds a Mermaid diagram',
            line,
            name: 'no-mermaid',
        }));
}

const characters = new Intl.Segmenter('en', { granularity: 'grapheme' });

const widthOf = (line: string): number => [...characters.segment(line.trimEnd())].length;

export function schemas({ fences, path }: Page): Judged[] {
    if (!isReaderPage(path)) {
        return [];
    }

    return fences.flatMap(({ language, line, lines }) => {
        const widest = Math.max(0, ...lines.map((text) => widthOf(text)));

        return TEXT.has(language) &&
            widest > PHONE_COLUMNS &&
            lines.some((text) => DRAWN.test(text))
            ? [
                  {
                      fix: 'draw it top to bottom, shorten its words, and move the detail to a sentence beside it',
                      found: `a schema is ${String(widest)} columns wide`,
                      line: line + 1 + lines.findIndex((text) => widthOf(text) === widest),
                      name: 'schema-fits-a-phone',
                  },
              ]
            : [];
    });
}
