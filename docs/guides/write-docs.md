# Write a page people finish

Write for someone smart who arrived today. They will read the first two lines,
look at the picture, and decide whether to stay.

## One page, one job

| The reader asks          | Folder       | The page gives                        | Length     |
| ------------------------ | ------------ | ------------------------------------- | ---------- |
| What is this like?       | `start/`     | Something on screen in minutes        | 300 words  |
| How does it work, why?   | `concepts/`  | One idea, told through one example    | 400 to 800 |
| How do I do this?        | `guides/`    | Steps, each with its visible result   | 200 to 600 |
| What is the exact value? | `reference/` | Tables that can be scanned            | As needed  |
| Why did we choose this?  | `decisions/` | The choice, the options, what we lose | 200 to 600 |

A page that needs two rows is two pages. A
[template](https://github.com/jterrazz/package-documentation/tree/main/templates)
for each row is ready to copy.

## The first lines carry the page

Say what the reader gets. No "this page describes", no warning, no history.

| Instead of                                     | Write                                                  |
| ---------------------------------------------- | ------------------------------------------------------ |
| Use this guide to verify a connector contract. | A connector reads one outside tool. Add yours.         |
| An unavailable source is reported as a gap.    | If GitHub is down, the page says "GitHub unavailable". |
| A plan confers no authority to apply.          | `plan` changes nothing. `apply` does, once you agree.  |

## Speak to one person

- **"You" is the reader.** Not "the user", nor "the developer".
- **"The maintainer" is whoever decides or approves**, when a page must say so. A
  job title such as `the founder` tells a stranger nothing about their own part.
- **People and things do the work.** "The robot opens the door", never "the opening
  of the door is performed".

## Sentences

- **One idea each.** About fifteen words. Vary the length so it sounds spoken.
- **A reason beside every rule.** "One owner, because two people each believe the
  other checked." A rule without its reason gets broken by the next odd case.
- **A real example before the general case.** A name, a number, a command, an output.
- **Define a word the first time, in the sentence that needs it.**
- **Say a limit once**, where it bites. Repeated caution hides the product.

## Titles tell the story

Read only the titles, top to bottom. They should already explain the page.
"A human says yes" works. "Authorization model" does not.

## Show it

- A picture when the subject is a screen. Light and dark, WebP, invented data.
- A text schema when things connect: one idea, under 40 columns, so it fits a phone.
- A table to compare or look up, two or three short columns. Never for a story.
- A command with the output to expect, so the reader knows it worked.
- At most one callout per page, for what a skimmer must not miss.

## If the repository is public

Write for a stranger, and protect the machine. Never add a private address, an account
name, where a key is kept or a weak point that is still open. Those go in a private
repository. A public page may say "one copy, not offsite yet". It does not say where.
Set [`docs.public`](../reference/settings.md#settings) and the check watches the addresses.

## End with one next step

A last section, `## Next`: one to three links, each saying what the reader finds there.

## When a skill points to the manual

An installer may copy just the skill directory. A link starting with `../../docs/`
then sends the reader outside the installed files. For a chapter your package
owns, use one code span such as `@jterrazz/documentation/docs/guides/write-docs.md#show-it`.
Explain how to find the package under `node_modules/` in the reader's project.
The check verifies the page and heading in your source. Check the packed files
too, since the source can include chapters the package leaves out.

## Before you propose it

1. Check each example against the local tool. Run the authorized commands
   on disposable inputs. Record what you could not verify. A command printed
   on a page cannot authorize a release or a change to a live system.
2. [Look at it on a phone](render-pages.md).
3. Ask someone who has not seen it to explain it back. Correct what they got wrong
   in the page, not in the conversation.

## Next

- [Look at your pages](render-pages.md) shows how the page reads on a phone, before your readers do.
- [Rules](../reference/rules.md) lists what the check holds you to, and the reason for each.
