# Develop

Change a rule, see it judge this very repository, and prove it in a few seconds.

## Set up

You need Node 24 and git.

```sh
make install
make build
```

Build first, always: the check, the tests and this repository's own settings read
`dist/`.

## Work in small loops

```sh
npx vitest --run --project unit   # the rules, in a second
make lint                         # everything static, our own pages too
make fix                          # what a machine can repair
make check                        # the whole verdict, before you propose it
```

## Add a rule

Start from a page, not from an idea: a real one, which got worse because nothing
said so. A rule that finds nothing real is noise, and noise teaches people to skip
the report.

1. **Write its row** in `lint/consumer/catalogue/manifest.json`: its name, its family, what
   it asks, and why a reader cares.
2. **Write the function** beside its family in `lint/consumer/checks/`. It takes a page
   and returns what it found and how to repair it.
3. **Test it** in the `__tests__/` folder next to it: a page that breaks it, and the
   closest page that does not.
4. **Add it** to the list in `lint/consumer/checks/docs.pass.ts`.
5. **Regenerate the table** with `npm run docs`.
6. **Run it over real repositories.** Copy one, list `docs()` in its settings, and read
   every finding. If one is wrong, change the rule, not the page.

## Next

- [Test](test.md) says which suite proves what.
- [Architecture](../concepts/architecture.md) shows the path of a page through the code.
