import type { Judged } from '../../kit/checker/judged.js';
import { isReaderPage, isReadThrough, positionAt } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';
import { plainText } from '../../kit/project/slug.js';

const WORD_LIMIT = 2000;

const EM_DASH = /—/gu;

// invariant: an en dash with a character on both sides is a range (2020-2024) and stays; one with a space or a line's edge beside it punctuates.
const EN_DASH = /(?<!\S)–|–(?!\S)/gu;

const QUOTED_LINE = /^[^\S\n]*>.*$/gmu;

// Stryker disable next-line StringLiteral: a mutant's own words are none a repository avoids
const spoken = (page: Page): string => page.prose.replaceAll(QUOTED_LINE, '');

export function dashes(page: Page): Judged[] {
    const prose = spoken(page);

    return [
        ...[...prose.matchAll(EM_DASH)].map(({ index }) => ({ dash: 'an em dash', index })),
        ...[...prose.matchAll(EN_DASH)].map(({ index }) => ({ dash: 'an en dash', index })),
    ]
        .toSorted((left, right) => left.index - right.index)
        .map(({ dash, index }) => ({
            ...positionAt(prose, index),
            fix: 'say how the two ideas relate: a comma, a colon, a semicolon, parentheses or a full stop',
            found: `${dash} punctuates the sentence`,
            name: 'prose-has-no-dash',
        }));
}

const escaped = (text: string): string => text.replaceAll(/[.*+?^${}()|[\]\\]/gu, String.raw`\$&`);

/** Each word the repository chose not to write, with the one it writes instead. */
export function plainWords(words: Readonly<Record<string, string>>): (page: Page) => Judged[] {
    const avoided = Object.entries(words).map(([word, instead]) => ({
        instead,
        pattern: new RegExp(
            `(?<![\\p{L}\\p{N}])${word
                .trim()
                .split(/\s+/u)
                .map(escaped)
                .join(String.raw`\s+`)}(?![\\p{L}\\p{N}])`,
            'giu',
        ),
        word,
    }));

    return (page) => {
        if (!isReaderPage(page.path) || page.path.startsWith('docs/decisions/')) {
            return [];
        }
        const prose = spoken(page);

        return avoided.flatMap(({ instead, pattern, word }) =>
            [...prose.matchAll(pattern)].map(({ index }) => ({
                ...positionAt(prose, index),
                fix: `write \`${instead}\``,
                found: `the page says \`${word}\``,
                name: 'word-is-plain',
            })),
        );
    };
}

/** How many words a page runs, its fences and its tables aside. */
export function wordsIn({ cited }: Page): number {
    const prose = cited
        .split('\n')
        .filter((line) => !/^\s*\|/u.test(line))
        .join('\n');

    return plainText(prose).match(/[\p{L}\p{N}][\p{L}\p{N}'’.-]*/gu)?.length ?? 0;
}

export function finishable(page: Page): Judged[] {
    if (!isReadThrough(page.path)) {
        return [];
    }
    const words = wordsIn(page);

    return words <= WORD_LIMIT
        ? []
        : [
              {
                  fix: 'cut it in two pages with one job each, or move what is looked up to reference/',
                  found: `the page runs ${String(words)} words, over the limit of ${String(WORD_LIMIT)}`,
                  line: 1,
                  name: 'page-is-finishable',
              },
          ];
}

const VAGUE: ReadonlySet<string> = new Set([
    'click here',
    'here',
    'link',
    'read more',
    'this',
    'this link',
    'this page',
]);

const ADDRESS = /^(?:https?:\/\/|www\.)\S+$/iu;

export function vagueLinks(page: Page): Judged[] {
    return page.links
        .filter(({ form, image }) => !image && (form === 'markdown' || form === 'html'))
        .flatMap(({ label, offset }) => {
            const text = plainText((label ?? '').replaceAll(/[`*]/gu, '')).replace(
                /[.,:;!]+$/u,
                '',
            );

            return VAGUE.has(text.toLowerCase()) || ADDRESS.test(text)
                ? [
                      {
                          ...positionAt(page.prose, offset),
                          fix: 'name what the reader finds there, as a title would; an address meant to be read goes between `<` and `>`',
                          found: `a link reads \`${text}\``,
                          name: 'link-says-where',
                      },
                  ]
                : [];
        });
}
