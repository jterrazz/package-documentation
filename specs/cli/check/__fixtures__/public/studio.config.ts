import { createRequire } from 'node:module';

// outside: a consumer imports `@jterrazz/documentation/config`; the spec imports the build under test, whose address the runner gives.
const { docs } = createRequire(import.meta.url)(`${process.env.STUDIO_TEST_REPO}/dist/config.js`);

export default { docs: { pages: ['wiki/**'], public: true, words: { utilise: 'use' } }, kind: 'content', presets: [docs()] };
