const FRONTMATTER = /^---\n.*?\n---(?:\n|$)/su;

// outside: a generated region is written between markers by the program that owns it (`<!-- GENERATED:name -->` ... `<!-- /GENERATED:name -->`): its text is that program's, and a rule about a page would only ask the page to fight it.
const GENERATED_REGION = /<!-- GENERATED:(?<name>\S+)[^>]*-->.*?<!-- \/GENERATED:\k<name> -->/gsu;

const HTML_COMMENT = /<!--.*?-->/gsu;

// invariant: a code span closes on a run of as many backticks as opened it, and never crosses a blank line.
const CODE_SPAN = /(?<!`)(?<ticks>`+)(?!`)(?:(?!\n\s*\n).)+?(?<!`)\k<ticks>(?!`)/gsu;

// invariant: each run of spaces belongs to the indent or to the list marker. A second match for the same spaces makes blanked rows quadratic.
const FENCE = /^(?<indent>[ >]*(?:(?:[-*+]|\d+[.)])[ ]+)?)(?<marks>`{3,}|~{3,})(?<info>.*)$/u;

export type Fence = {
    /** The language the opening line names, empty when it names none. */
    language: string;
    /** The line of the opening fence, from 1. */
    line: number;
    lines: string[];
};

export type Masked = {
    /** The page with everything that is no prose turned to spaces, code spans kept, so every offset still holds. */
    cited: string;
    fences: Fence[];
    /** The same, code spans turned to spaces too. */
    prose: string;
};

const blanked = (text: string): string => text.replaceAll(/[^\n]/gu, ' ');

type Opened = { fence: Fence; marks: string };

const closes = (line: string, { marks }: Opened): boolean => {
    const trimmed = line.replace(/^[ >]*/u, '').trimEnd();

    return trimmed.length >= marks.length && trimmed === (marks[0] ?? '').repeat(trimmed.length);
};

function withoutFences(text: string): { fences: Fence[]; text: string } {
    const fences: Fence[] = [];
    const kept: string[] = [];
    let opened: null | Opened = null;

    for (const [index, line] of text.split('\n').entries()) {
        if (opened !== null) {
            if (closes(line, opened)) {
                opened = null;
            } else {
                opened.fence.lines.push(line);
            }
            kept.push(blanked(line));
            continue;
        }
        const { info = '', marks } = FENCE.exec(line)?.groups ?? {};
        if (marks === undefined || (marks.startsWith('`') && info.includes('`'))) {
            kept.push(line);
            continue;
        }
        const fence = { language: info.trim().split(/\s/u)[0] ?? '', line: index + 1, lines: [] };
        fences.push(fence);
        opened = { fence, marks };
        kept.push(blanked(line));
    }

    return { fences, text: kept.join('\n') };
}

/** A page with its frontmatter, its generated regions, its comments and its code turned to spaces. */
export function masked(text: string): Masked {
    const written = text.replace(FRONTMATTER, blanked).replaceAll(GENERATED_REGION, blanked);
    const { fences, text: unfenced } = withoutFences(written);
    const cited = unfenced.replaceAll(HTML_COMMENT, blanked);

    return { cited, fences, prose: cited.replaceAll(CODE_SPAN, blanked) };
}
