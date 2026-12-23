import type { Judged } from '../../kit/checker/judged.js';
import { positionAt } from '../../kit/project/page.js';
import type { Page } from '../../kit/project/page.js';

const ADDRESS = /(?<![\d.])(?<bytes>\d{1,3}(?:\.\d{1,3}){3})(?<width>\/\d{1,2})?(?![\d.]*\d)/gu;

// invariant: a network written whole, `10.42.0.0/16`, names no machine.
const NETWORK = /\.0\/\d{1,2}$/u;

// outside: the resolver Tailscale gives every one of its users.
const SHARED = '100.100.100.100';

function isPrivate(address: string): boolean {
    const [first = 0, second = 0] = address.split('.').map(Number);

    return (
        first === 10 ||
        (first === 172 && second >= 16 && second <= 31) ||
        (first === 192 && second === 168) ||
        (first === 100 && second >= 64 && second <= 127)
    );
}

const EMAIL = /(?<![\w.+/:-])[\w.+-]+@(?<host>[\w-]+(?:\.[\w-]+)*\.[a-z]{2,})(?![\w/:@-])/giu;

// outside: RFC 2606 and RFC 6761 keep these names for documentation, so no one owns an address there.
const RESERVED = /(?:^|\.)(?:example\.(?:com|net|org)|example|invalid|localhost|test)$/iu;

function reachesNobody(host: string): boolean {
    // outside: RFC 4251 has a vendor name its own algorithm `name@domain`, so these two hosts end the name of a cipher.
    const algorithm = host === 'libssh.org' || host === 'openssh.com';

    // value: a host that opens on a version, as in `ssh2@1.17.0.patch`, is a file of a package.
    const version = /^\d+\.\d/u.test(host);

    return RESERVED.test(host) || algorithm || version;
}

/** What a public page gives away: the address of a machine on a private network, the address of a person. */
export function secretsOfTheHouse({ text }: Page): Judged[] {
    const name = 'public-page-is-safe';
    const machines = [...text.matchAll(ADDRESS)].flatMap(({ 0: whole, groups, index }) =>
        isPrivate(groups?.bytes ?? '') && !NETWORK.test(whole) && whole !== SHARED
            ? [
                  {
                      ...positionAt(text, index),
                      fix: 'name the machine by its role, or write an address kept for examples, such as 192.0.2.10',
                      found: `the page shows a private address, ${whole}`,
                      name,
                  },
              ]
            : [],
    );
    const people = [...text.matchAll(EMAIL)].flatMap(({ groups, index }) =>
        reachesNobody(groups?.host ?? '')
            ? []
            : [
                  {
                      ...positionAt(text, index),
                      fix: 'link the place where people ask, such as the issues of the repository',
                      found: 'the page shows an e-mail address',
                      name,
                  },
              ],
    );

    return [...machines, ...people];
}
