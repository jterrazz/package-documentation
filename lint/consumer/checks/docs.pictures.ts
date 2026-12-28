import { posix } from 'node:path';

import type { Judged } from '../../kit/checker/judged.js';
import { localTarget, pathFrom } from '../../kit/project/links.js';
import type { Link } from '../../kit/project/links.js';
import { isReaderPage, positionAt } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';

const PICTURE_BLOCK = /<picture\b[^>]*>.*?<\/picture>/gisu;

const HEADING_BLOCK = /<h[1-6]\b[^>]*>.*?<\/h[1-6]>/gisu;

const LEAST_WORDS = 3;

type Span = { end: number; start: number };

const spansOf = (text: string, pattern: RegExp): Span[] =>
    [...text.matchAll(pattern)].map(({ 0: block, index }) => ({
        end: index + block.length,
        start: index,
    }));

// Stryker disable next-line EqualityOperator: a block opens on `#` or `<` and closes on `>` or a line's end, where no picture starts
const isWithin = (offset: number, { end, start }: Span): boolean => offset > start && offset < end;

// outside: a badge is a picture of a word or two, so its name says all it shows: shields.io draws most, and GitHub serves a workflow's as `badge.svg`.
const isBadge = (target: string): boolean =>
    /\/\/(?:img\.)?shields\.io\/|\/badge\.svg(?:\?|$)/u.test(target);

const wordsOf = (text: string): number => text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;

export function alternativeTexts(page: Page): Judged[] {
    if (!isReaderPage(page.path)) {
        return [];
    }
    const titles = spansOf(page.prose, HEADING_BLOCK);

    return page.links
        .filter(({ image }) => image)
        .flatMap(({ form, label, offset, target }) => {
            const isSource = form === 'html' && !/^<img\b/iu.test(page.prose.slice(offset));
            // invariant: a logo inside the title repeats the title, and an empty text is how HTML says so.
            const repeatsTitle = label === '' && titles.some((span) => isWithin(offset, span));
            if (
                isSource ||
                repeatsTitle ||
                wordsOf(label ?? '') >= (isBadge(target) ? 1 : LEAST_WORDS)
            ) {
                return [];
            }

            return [
                {
                    ...positionAt(page.prose, offset),
                    fix: 'say what a reader would see, in one short sentence',
                    found:
                        label === null || label === ''
                            ? 'a picture has no alternative text'
                            : `a picture says only \`${label}\``,
                    name: 'picture-has-alternative-text',
                },
            ];
        });
}

const THEMED = /-(?<theme>light|dark)(?<extension>\.[a-z\d]+)$/iu;

function twinOf(path: string): null | string {
    const theme = THEMED.exec(path)?.groups?.theme;

    return theme === undefined
        ? null
        : path.replace(
              THEMED,
              `-${theme.toLowerCase() === 'light' ? 'dark' : 'light'}$<extension>`,
          );
}

type Exists = (path: string) => boolean;

function themeFinding(page: Page, link: Link, exists: Exists): Judged[] {
    const path = localTarget(link.target)?.path ?? '';
    const twin = twinOf(path);
    if (twin === null) {
        return [];
    }
    const at = { ...positionAt(page.prose, link.offset), name: 'picture-follows-the-theme' };
    const wanted = pathFrom(page.path, twin);
    if (!exists(wanted)) {
        return [
            {
                ...at,
                fix: `save ${posix.basename(twin)} beside it`,
                found: `${posix.basename(path)} has no twin`,
            },
        ];
    }
    const block = spansOf(page.prose, PICTURE_BLOCK).find((span) => isWithin(link.offset, span));

    return link.form === 'html' &&
        block !== undefined &&
        page.links.some((other) => {
            if (other.form !== 'html' || !other.image || !isWithin(other.offset, block)) {
                return false;
            }
            const local = localTarget(other.target);
            return local !== null && pathFrom(page.path, local.path) === wanted;
        })
        ? []
        : [
              {
                  ...at,
                  fix: 'show the two in one `<picture>`: a `<source media="(prefers-color-scheme: dark)">` for the dark one, an `<img>` for the light one',
                  found: `${posix.basename(path)} is shown without ${posix.basename(twin)}`,
              },
          ];
}

export function themes(exists: Exists): (page: Page) => Judged[] {
    return (page) =>
        isReaderPage(page.path)
            ? page.links
                  .filter(({ image }) => image)
                  .flatMap((link) => themeFinding(page, link, exists))
            : [];
}
