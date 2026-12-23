import type { Judged } from '../../kit/checker/judged.js';
import type { Page } from '../../kit/project/page.js';

const BLOCK_LIMIT = 12;

const SECTION_LIMIT = 30;

const RUN_LIMIT = 15;

const LIST = /^\s*(?:[-*+]|\d+[.)])\s/u;

const TABLE = /^\s*\|/u;

const HEADING = /^(?<hashes>#{1,6})\s/u;

/** Paragraphs and list items over the limit. */
export function longBlocks({ cited }: Page): Judged[] {
    const found: Judged[] = [];
    let length = 0;
    let start = 0;
    const close = (): void => {
        if (length > BLOCK_LIMIT) {
            found.push({
                fix: 'cut it where the subject changes, or turn an enumeration into a list',
                found: `a block of ${String(length)} lines, over the limit of ${String(BLOCK_LIMIT)}`,
                line: start,
                name: 'prose-block-is-short',
            });
        }
        length = 0;
    };
    for (const [index, line] of cited.split('\n').entries()) {
        if (line.trim() === '' || HEADING.test(line) || TABLE.test(line)) {
            close();
            continue;
        }
        if (LIST.test(line)) {
            close();
        }
        start = length === 0 ? index + 1 : start;
        length += 1;
    }
    close();

    return found;
}

type Section = { broken: boolean; line: number; prose: number; title: string };

function sectionsOf(cited: string): Section[] {
    const sections: Section[] = [];
    for (const [index, line] of cited.split('\n').entries()) {
        const level = HEADING.exec(line)?.groups?.hashes?.length;
        if (level !== undefined && level <= 2) {
            // invariant: a title names the page; it is not one of its sections.
            sections.push({ broken: level === 1, line: index + 1, prose: 0, title: line.trim() });
            continue;
        }
        const current = sections.at(-1) ?? { broken: true, line: 0, prose: 0, title: '' };
        if (level !== undefined || LIST.test(line)) {
            current.broken = true;
        } else if (line.trim() !== '' && !TABLE.test(line)) {
            current.prose += 1;
        }
    }

    return sections;
}

/** Sections of prose no subheading nor list breaks. */
export function flatSections({ cited }: Page): Judged[] {
    return sectionsOf(cited)
        .filter(({ broken, prose }) => !broken && prose > SECTION_LIMIT)
        .map(({ line, prose, title }) => ({
            fix: 'give each idea its own `###`, or turn an enumeration into a list',
            found: `\`${title}\` runs ${String(prose)} lines of prose with no subheading and no list`,
            line,
            name: 'long-section-has-subheadings',
        }));
}

const OPENS = /[([{]\s*$/u;

const CLOSES = /^\s*[)\]}]/u;

// invariant: a formatter drops a blank line that follows an opener or precedes a closer; the one named is the middle one of those it keeps.
function survivingBreak(run: readonly string[]): number | undefined {
    const kept = run
        .map((_, index) => index + 1)
        .filter(
            (at) =>
                at < run.length && !OPENS.test(run[at - 1] ?? '') && !CLOSES.test(run[at] ?? ''),
        );

    return kept.toSorted(
        (left, right) => Math.abs(left - run.length / 2) - Math.abs(right - run.length / 2),
    )[0];
}

/** Runs of code no blank line opens. */
export function airlessFences({ fences }: Page): Judged[] {
    return fences.flatMap(({ line, lines }) => {
        const found: Judged[] = [];
        let run: string[] = [];
        const close = (end: number): void => {
            if (run.length > RUN_LIMIT) {
                const from = line + end - run.length;
                const at = survivingBreak(run);
                found.push({
                    fix:
                        at === undefined
                            ? 'show less: keep the lines the page explains'
                            : `leave a blank line after line ${String(from + at)}, or show less`,
                    found: `a fenced block runs ${String(run.length)} lines unbroken, over the limit of ${String(RUN_LIMIT)}`,
                    line,
                    name: 'fenced-run-is-short',
                });
            }
            run = [];
        };
        for (const [index, text] of lines.entries()) {
            if (text.trim() === '') {
                close(index);
            } else {
                run.push(text);
            }
        }
        close(lines.length);

        return found;
    });
}
