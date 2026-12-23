import type { Judged } from '../../kit/checker/judged.js';

/** A file of `docs/_assets/`: its path, its bytes, and whether it moves. */
export type Asset = { animated: boolean; path: string; size: number };

const KILOBYTE = 1000;

const STILL_LIMIT = 500 * KILOBYTE;

const MOVING_LIMIT = 1500 * KILOBYTE;

const PICTURE = /\.(?:avif|gif|jpe?g|mp4|png|svg|webm|webp)$/iu;

/** Whether a picture moves: a video, an animated GIF, WebP or PNG. */
export function isAnimated(path: string, bytes: Buffer): boolean {
    if (/\.(?:mp4|webm)$/iu.test(path)) {
        return true;
    }
    // outside: a WebP marks its animation with an `ANIM` chunk, a PNG with `acTL`, a GIF by a second graphic control block.
    if (/\.gif$/iu.test(path)) {
        return bytes.toString('latin1').split('\u{21}\u{F9}\u{04}').length > 2;
    }

    return bytes.subarray(0, 4096).includes(/\.webp$/iu.test(path) ? 'ANIM' : 'acTL');
}

export function heavyAsset({ animated, path, size }: Asset): Judged[] {
    const limit = animated ? MOVING_LIMIT : STILL_LIMIT;

    return !PICTURE.test(path) || size <= limit
        ? []
        : [
              {
                  fix: animated
                      ? 'cut it to the seconds that matter, or save it as an animated WebP'
                      : 'save it as WebP at the width the page shows, twice that for a sharp screen',
                  found: `the picture weighs ${String(Math.round(size / KILOBYTE))} KB, over ${String(limit / KILOBYTE)} KB`,
                  name: 'picture-is-light',
              },
          ];
}

export const unusedAsset = (): Judged => ({
    fix: 'show it, link it, or delete it: git keeps its history',
    found: 'no tracked file shows or links it',
    name: 'picture-is-used',
});
