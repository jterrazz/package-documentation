import { ATTRIBUTES } from './links.js';
import { CODE_SPAN } from './masked.js';

// invariant: a literal tag or Markdown inside a code span still contributes to the anchor.
const outsideCode = (pattern: string) =>
    new RegExp(`(?<code>${CODE_SPAN.source})|${pattern}`, 'gsu');

const TAG = outsideCode(`<(?=[^>])${ATTRIBUTES}>`);

const LINK = outsideCode(String.raw`!?\[(?<label>[^\]]*)\](?:\([^)]*\)|\[[^\]]*\])`);

const EMPHASIS = outsideCode(String.raw`(?<![\p{L}\p{N}_])_(?<inner>[^_]+)_(?![\p{L}\p{N}_])`);

// outside: what GitHub keeps of a heading in its anchor: letters, digits, marks, the underscore, the hyphen and the space it turns to a hyphen.
const DROPPED = /[^\p{L}\p{N}\p{M}\p{Pc}\- ]/gu;

/** The words of a heading or a link, its Markdown and its tags removed. */
export const plainText = (written: string): string =>
    written
        .replaceAll(LINK, '$<code>$<label>')
        .replaceAll(TAG, '$<code>')
        .replaceAll(EMPHASIS, '$<code>$<inner>')
        .trim();

/** Names each heading of one page as GitHub does, a repeated one numbered from `-1`. */
export function slugger(): (heading: string) => string {
    const seen = new Map<string, number>();

    return (heading) => {
        const base = plainText(heading).toLowerCase().replaceAll(DROPPED, '').replaceAll(' ', '-');
        let slug = base;
        while (seen.has(slug)) {
            const next = (seen.get(base) ?? 0) + 1;
            seen.set(base, next);
            slug = `${base}-${String(next)}`;
        }
        seen.set(slug, 0);

        return slug;
    };
}
