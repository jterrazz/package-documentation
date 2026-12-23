# Look at your pages

One command shows your pages as GitHub does: on a phone in the dark, and on a
desk in the light. It also lists what the phone cuts and which pictures are broken.

## Install the browser

The pictures come from Chromium, driven by
[Playwright](https://playwright.dev). Neither is installed with this package,
because the check alone does not need them and they weigh a lot.

```sh
npm install --save-dev playwright
npx playwright install chromium
```

In a repository with no `package.json`, let `npx` fetch both packages:

```sh
npx --yes --package=playwright@1.63.0 -- playwright install chromium

npx --yes --package=playwright@1.63.0 \
  --package=@jterrazz/documentation@1 \
  -- documentation render
```

## Render everything

```sh
npx documentation render
```

With no page named, it takes `README.md` and `docs/`, decision records aside.
Name pages to see only those: `npx documentation render docs/guides/release.md`.

Everything stays on your machine. The browser has no window and no network.

## Read the report

```text
broken  README.md  docs/_assets/hero.webp
cut     docs/guides/release.md  214 px
        of a table: Step Command
remote  README.md  https://img.example/a.svg
27 page(s) shown on a phone and a desk,
saved in .artifacts/documentation/
```

| Line     | It means                                        | What to do                                |
| -------- | ----------------------------------------------- | ----------------------------------------- |
| `broken` | A picture of this repository does not load      | Correct its path                          |
| `spills` | The whole page scrolls sideways                 | Shorten what is too wide, often a name    |
| `cut`    | A table or a block hides its end on a phone     | Drop a column, or accept it for a command |
| `remote` | A picture lives elsewhere, so it was not loaded | Look at it once on GitHub                 |

`broken` and `spills` make the command fail. `cut` does not: a long command scrolls,
and that is often fine.

## Look, then decide

Open the two pictures of a page, `<page>-phone.png` and `<page>-desk.png`. Read the
phone first. If you want to stop before the second screen, so will your reader.

## Next

- [Write a page people finish](write-docs.md) says how to shorten what you just saw.
