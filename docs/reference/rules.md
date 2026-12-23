# Rules

What each rule asks, and what a reader loses without it.

A finding names its rule as `docs(<rule>)`. An [old repository](../guides/adopt.md) records its count and lowers it later.

Three words decide which pages a rule reads:

- **Every page**: the Markdown a repository documents itself with. That is each `README.md`, `docs/`, the briefs (`CLAUDE.md`, `AGENTS.md`: what a coding agent reads first) and the skills. Links, titles and skills are judged there.
- **A page for readers**: every `README.md`, and `docs/`, decision records aside. Pictures, schemas and words are judged there.
- **A page read through**: `docs/start/`, `docs/guides/` and `docs/concepts/`. Only these owe a `## Next` and a length someone can finish.

Other Markdown is not read: an article, a research note or the content of a site is what a repository makes, not how it explains itself. [`docs.pages`](settings.md#settings) adds the pages you want judged too. A folder whose name starts with `_` and `vendor/` are set aside, `docs/_assets/` excepted.

One rule goes further: `own-address-resolves` also reads the code, since a script or a config names pages of the manual too.

A repository whose `kind` is `content`, so with no code to build, may live with its README alone. `manual-present`, `brief-routes-to-the-map` and the link to the map ask nothing there until a `docs/` exists. `required-pages-present` never does.

## If you disagree with a rule

[Open an issue](https://github.com/jterrazz/package-documentation/issues) with the page and the finding. A rule that is wrong about a real page gets changed. Meanwhile, `typescript baseline` [holds the finding](../guides/adopt.md#record-the-debt), so your checks stay green.

<!-- GENERATED:rules -->

## The shape of the manual

| Rule                                                                                  | What it asks                                                                                                                                            | Why                                                                                            |
| ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| <a id="brief-routes-to-the-map"></a>`brief-routes-to-the-map`                         | Once there is a manual, the root `CLAUDE.md` routes to its map, `docs/README.md`.                                                                       | An agent opens the brief first, and what the brief does not point to it never reads.           |
| <a id="manual-present"></a>`manual-present`                                           | Every repository that holds code carries a `docs/` manual.                                                                                              | A repository without one is explained only by whoever wrote it.                                |
| <a id="map-matches-pages"></a>`map-matches-pages`                                     | The map links every page of the four sections, and only pages that exist.                                                                               | A page the map leaves out is a page no reader finds.                                           |
| <a id="map-present"></a>`map-present`                                                 | The manual opens on its map, `docs/README.md`.                                                                                                          | It is the one page a visitor can guess the address of.                                         |
| <a id="no-agents-brief"></a>`no-agents-brief`                                         | An `AGENTS.md` beside `CLAUDE.md` is the same file, through a symlink.                                                                                  | Two briefs drift apart, and two agents then follow two sets of instructions.                   |
| <a id="no-cross-repository-link"></a>`no-cross-repository-link`                       | No link of the manual reaches into another repository by a path.                                                                                        | The path works only on the machine where the two clones sit side by side.                      |
| <a id="no-loose-file"></a>`no-loose-file`                                             | The only file directly under `docs/` is the map.                                                                                                        | A file outside the sections has no kind of reader, so nobody knows when to open it.            |
| <a id="no-unknown-subfolder"></a>`no-unknown-subfolder`                               | The manual holds no folder but `start/`, `guides/`, `concepts/`, `reference/`, `decisions/` and `_assets/`.                                             | A reader who knows one repository of the family then knows where to look in every other.       |
| <a id="page-named-in-kebab-case"></a>`page-named-in-kebab-case`                       | A page is named `kebab-case.md`, with no number.                                                                                                        | The map gives the order, and a number in a name moves every link when a page is added.         |
| <a id="page-names-a-subject"></a>`page-names-a-subject`                               | A page is named for a subject, never for the state of a piece of work.                                                                                  | A draft or a review is out of date the day the work moves, and git already keeps the history.  |
| <a id="readme-answers-the-newcomer"></a>`readme-answers-the-newcomer`                 | The root README holds `Why it exists`, `How it works`, `Try it` or `Install`, then `Find your way`, in that order, and links the map once there is one. | A visitor asks these four questions in this order, and leaves at the first one with no answer. |
| <a id="release-guide-present-when-shipping"></a>`release-guide-present-when-shipping` | A repository that ships an image or a package carries `guides/release.md`.                                                                              | A release nobody wrote down is one only its author can repeat.                                 |
| <a id="required-pages-present"></a>`required-pages-present`                           | The manual of a repository that holds code has `concepts/architecture.md`, `guides/develop.md` and `guides/test.md`.                                    | These are the three questions every contributor asks on the first day.                         |
| <a id="section-is-flat"></a>`section-is-flat`                                         | A section holds pages and no folder.                                                                                                                    | A folder inside a section is a section the map cannot show.                                    |

## The shape of a page

| Rule                                                                | What it asks                                                                                                                      | Why                                                                 |
| ------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| <a id="page-ends-with-next"></a>`page-ends-with-next`               | A page of `start/`, `guides/` or `concepts/` ends on `## Next`: one to three links, each followed by what the reader finds there. | A page that just stops sends its reader back to the map.            |
| <a id="page-has-one-title"></a>`page-has-one-title`                 | A page has one title, on its first line of content, and its headings never skip a level.                                          | GitHub builds the outline of the page from them.                    |
| <a id="page-is-well-formed"></a>`page-is-well-formed`               | A page reads the same in every Markdown renderer: the rules of rumdl whose finding a reader would see.                            | A list or a table one renderer forgives, another shows as raw text. |
| <a id="page-opens-with-a-sentence"></a>`page-opens-with-a-sentence` | After its title, a page says in a sentence what the reader gets.                                                                  | The first two lines decide whether the rest is read.                |

## Links

| Rule                                                    | What it asks                                                                                                | Why                                                                                         |
| ------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| <a id="html-link-resolves"></a>`html-link-resolves`     | The `href`, `src` and `srcset` of an HTML tag reach a file on disk.                                         | A README lays its header out in HTML, where Markdown linters do not look.                   |
| <a id="link-anchor-resolves"></a>`link-anchor-resolves` | A link to `page.md#title` names a heading or an HTML id of that page.                                       | GitHub opens the page at its top without a word, and the reader hunts for the passage.      |
| <a id="link-resolves"></a>`link-resolves`               | A relative link reaches a file on disk, or a tree git ignores.                                              | A dead link ends the visit.                                                                 |
| <a id="own-address-resolves"></a>`own-address-resolves` | An absolute GitHub address of this repository, on its `main` branch, names a file and a heading that exist. | It is still an internal link, and no other check looks at it when a page is renamed.        |
| <a id="path-resolves"></a>`path-resolves`               | A repository path written in backticks names something on disk, or in a tree git ignores.                   | A reader copies the path, and a wrong one costs them the search the page was meant to save. |

## Pictures

| Rule                                                                    | What it asks                                                                                   | Why                                                                                        |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| <a id="picture-follows-the-theme"></a>`picture-follows-the-theme`       | A `*-light` picture has its `*-dark` twin, and the page shows the two through one `<picture>`. | A white screenshot on a dark page dazzles, and a dark one disappears.                      |
| <a id="picture-has-alternative-text"></a>`picture-has-alternative-text` | A picture says in three words or more what it shows. A badge says its name.                    | It is all that remains when the picture does not load, or for someone who does not see it. |
| <a id="picture-is-light"></a>`picture-is-light`                         | A picture of the manual weighs 500 KB at most, an animated one 1.5 MB.                         | On a phone a heavy picture is a blank box for as long as the reader is willing to wait.    |
| <a id="picture-is-used"></a>`picture-is-used`                           | Every file of `docs/_assets/` is shown or linked by a tracked file.                            | An unused picture is downloaded by every clone and updated by nobody.                      |

## Schemas

| Rule                                                  | What it asks                              | Why                                                                                           |
| ----------------------------------------------------- | ----------------------------------------- | --------------------------------------------------------------------------------------------- |
| <a id="no-mermaid"></a>`no-mermaid`                   | No page holds a Mermaid diagram.          | It does not render in every reader, and on a phone it shrinks until its words cannot be read. |
| <a id="schema-fits-a-phone"></a>`schema-fits-a-phone` | A text schema is 40 columns wide at most. | A phone shows about 40 columns of code, and a schema seen by halves explains nothing.         |

## Words

| Rule                                                                    | What it asks                                                                                                       | Why                                                                                       |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| <a id="fence-names-its-language"></a>`fence-names-its-language`         | A fenced block names its language.                                                                                 | GitHub then colours it, and a tool knows a command from its output.                       |
| <a id="fenced-run-is-short"></a>`fenced-run-is-short`                   | A fenced block breathes within fifteen lines.                                                                      | Code with no blank line shows no steps.                                                   |
| <a id="link-says-where"></a>`link-says-where`                           | The text of a link names its destination: never `here`, `click here`, `this page`, `link` or a bare address.       | Readers scan the links, and a screen reader lists them with nothing around them.          |
| <a id="long-section-has-subheadings"></a>`long-section-has-subheadings` | A section over thirty lines of prose is broken by a subheading or a list.                                          | A reader who comes back cannot find their place in it.                                    |
| <a id="page-is-finishable"></a>`page-is-finishable`                     | A page of `start/`, `guides/` or `concepts/` runs 2,000 words at most, fences and tables aside.                    | Past ten minutes a page is a reference, and it should be cut or moved there.              |
| <a id="prose-block-is-short"></a>`prose-block-is-short`                 | A paragraph or a list item runs twelve lines at most.                                                              | A wall of text is skipped, not read.                                                      |
| <a id="prose-has-no-dash"></a>`prose-has-no-dash`                       | Prose uses commas, colons, semicolons, parentheses and full stops, never an em dash, nor an en dash between words. | A dash joins two ideas without saying how they relate, which the reader is left to guess. |
| <a id="word-is-plain"></a>`word-is-plain`                               | A page uses the words its repository chose: `docs.words` maps each one to avoid to the one to write.               | Two names for one thing make the reader look for a difference.                            |

## Decisions

| Rule                                                                                    | What it asks                                                                                         | Why                                                                           |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| <a id="decision-heading-carries-its-number"></a>`decision-heading-carries-its-number`   | A decision record opens on `# ADR-NNN: Title`, with its own number.                                  | A record cited by its number is checked against its title.                    |
| <a id="decision-listed-in-the-map"></a>`decision-listed-in-the-map`                     | The decisions folder keeps no `README.md`: the map links the folder.                                 | A hand-written index is a copy, and it is wrong as soon as a record is added. |
| <a id="decision-named-by-number-and-subject"></a>`decision-named-by-number-and-subject` | A decision record is named `NNN-kebab-case.md`.                                                      | The number is how people cite it and the subject is how they recognise it.    |
| <a id="decision-number-unique"></a>`decision-number-unique`                             | One number belongs to one record.                                                                    | A number two records share cites neither.                                     |
| <a id="decision-replacement-is-mutual"></a>`decision-replacement-is-mutual`             | A replaced record and the one that replaces it name each other.                                      | A reader who lands on either must learn which one holds.                      |
| <a id="decision-status-known"></a>`decision-status-known`                               | A decision record states `Proposed`, `Accepted`, `Deprecated` or `Superseded by [ADR-NNN](file.md)`. | A reader must know whether the decision still holds before reading it.        |
| <a id="decision-template-present"></a>`decision-template-present`                       | A manual that keeps decisions carries `decisions/_template.md`.                                      | Whoever writes the next record starts from the shape of the others.           |
| <a id="decisions-numbered-contiguously"></a>`decisions-numbered-contiguously`           | Decision records are numbered from 001 without a gap.                                                | A gap reads as a record somebody removed.                                     |

## Skills

| Rule                                                                | What it asks                                                                        | Why                                                                   |
| ------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| <a id="page-reference-resolves"></a>`page-reference-resolves`       | Every manual page a skill names is one its package ships.                           | A skill is read where it is installed, where nobody can correct it.   |
| <a id="skill-frontmatter-reads"></a>`skill-frontmatter-reads`       | A skill's `SKILL.md` opens on YAML that parses and states a name and a description. | An installer that cannot read it keeps the old copy and says nothing. |
| <a id="skill-links-its-references"></a>`skill-links-its-references` | A skill's `SKILL.md` links every page of its `references/` folder.                  | An agent opens a reference only where the skill points to it.         |

## Privacy

| Rule                                                  | What it asks                                                                                                                                                                                        | Why                                                                                 |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| <a id="public-page-is-safe"></a>`public-page-is-safe` | Where `docs.public` is true, no page holds a private network address nor an e-mail address. An address kept for examples and the name of an SSH algorithm (`session-bind@openssh.com`) are neither. | A public page is copied within minutes, and what it gave away cannot be taken back. |

<!-- /GENERATED:rules -->
