import { describe, expect, test } from 'vitest';

import { secretsOfTheHouse } from '../docs.privacy.js';
import { fixesOf, foundBy } from './docs.page.fixtures.js';

const name = 'public-page-is-safe';

describe('docs.privacy', () => {
    test('secretsOfTheHouse: finds a private machine, in code too, and no public or documented address', () => {
        // Given - one address of each private range, its neighbours, whole networks, a shared resolver and a version
        const page = [
            '100.127.0.1 and 10.0.4.12 and 172.16.0.1 and 172.31.9.9 and 192.168.1.20/24 and 100.64.0.7',
            '```sh',
            'ssh 10.1.1.1',
            '```',
            '172.15.0.1 172.32.0.1 192.169.0.1 11.0.0.1 9.16.0.1 9.64.0.1 9.168.0.1 192.0.2.10 100.63.0.1 100.128.0.1 8.8.8.8 1.10.0.0.1',
            '10.0.0.0/8 172.16.0.0/12 192.168.139.0/24 100.64.0.0/10 100.100.100.100',
        ];

        // Then - the seven machines
        expect(foundBy(secretsOfTheHouse, page)).toStrictEqual([
            `1 ${name}: the page shows a private address, 100.127.0.1`,
            `1 ${name}: the page shows a private address, 10.0.4.12`,
            `1 ${name}: the page shows a private address, 172.16.0.1`,
            `1 ${name}: the page shows a private address, 172.31.9.9`,
            `1 ${name}: the page shows a private address, 192.168.1.20/24`,
            `1 ${name}: the page shows a private address, 100.64.0.7`,
            `3 ${name}: the page shows a private address, 10.1.1.1`,
        ]);
    });

    test('secretsOfTheHouse: finds the address of a person, and no package, remote or example', () => {
        // Given - one address, and four texts that only look like one
        const page = [
            'Write to jane.doe@studio.fr.',
            'you@example.com, a@b.test, npm i @a/b@1.2.3, git@github.com:a/b.git',
        ];

        // Then - the one that reaches somebody, never repeated in the message
        expect(foundBy(secretsOfTheHouse, page)).toStrictEqual([
            `1 ${name}: the page shows an e-mail address`,
        ]);
    });

    test('secretsOfTheHouse: reads the name of an SSH algorithm or of a patch as no address', () => {
        // Given - names two vendors write as `algorithm@vendor`, two patched packages, and three people whose hosts come close
        const page = [
            'curve25519-sha256@libssh.org, chacha20-poly1305@openssh.com',
            'ssh2@1.17.0.patch and ssh2@10.17.0.patch',
            'jane.doe@openssh.org',
            'jane.doe@163.com',
            'jane.doe@studio1.2b.fr',
        ];

        // Then - the people alone
        expect(foundBy(secretsOfTheHouse, page)).toStrictEqual([
            `3 ${name}: the page shows an e-mail address`,
            `4 ${name}: the page shows an e-mail address`,
            `5 ${name}: the page shows an e-mail address`,
        ]);
    });

    test('secretsOfTheHouse: says what to write instead', () => {
        // Given - a machine and a person
        // Then - a way for each
        expect(fixesOf(secretsOfTheHouse, '10.1.1.1 jane@studio.fr')).toStrictEqual([
            'name the machine by its role, or write an address kept for examples, such as 192.0.2.10',
            'link the place where people ask, such as the issues of the repository',
        ]);
    });
});
