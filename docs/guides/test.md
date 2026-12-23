# Test

Two suites: one proves each rule on a few lines of text, the other runs the built
package on whole repositories.

## Run one

```sh
npx vitest --run --project unit       # the rules, alone
npx vitest --run --project cli        # whole repositories
npx vitest --run specs/cli/render     # one subject
TEST_UPDATE=1 npx vitest --run specs  # rewrite expected outputs
```

`make test` builds first, then runs both. The `cli` suite reads `dist/`, so build again
after a change.

## What each one proves

| Suite                | It answers                                                                           |
| -------------------- | ------------------------------------------------------------------------------------ |
| `lint/**/__tests__/` | Does this rule find this mistake, and leave the page next to it?                     |
| `specs/cli/check/`   | Does `typescript check` find it in a repository, and pass one made of our templates? |
| `specs/cli/render/`  | Do the pictures and the report show what a reader would see?                         |

The `render` specs open Chromium without a window. Install it once with
`npx playwright install chromium`.

## Next

- [Develop](develop.md) has the six steps of a new rule, tests included.
