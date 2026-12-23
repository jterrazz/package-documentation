# Release

A release is a tag on GitHub. A workflow then builds the package and publishes it
to npm, so nobody publishes from a laptop.

## Choose the number

| What changed                                         | Number |
| ---------------------------------------------------- | ------ |
| A setting, an export or a rule's name is gone        | Major  |
| A new rule, a stricter one, a new command            | Minor  |
| A rule finds fewer wrong things, a page is corrected | Patch  |

A new rule may turn a repository red, and is still a minor version: each one
[records its debt](adopt.md) and upgrades when it is ready.

## Publish

1. **Change the version** in `package.json`, in a commit of its own on `main`.
2. **Run the gate** on that commit: `make check` ends green.
3. **Create the release** on GitHub, tagged `vX.Y.Z`, with what a reader of the notes
   must do. The maintainer does this step.
4. **Wait for the workflow** named Publish. It takes a few minutes.

## Know it worked

```sh
npm view @jterrazz/documentation version
```

It prints the number you chose. If the workflow failed, correct the cause and publish
the next patch: npm never accepts the same number twice.

## Next

- [Develop](develop.md) has the gate, step by step, for when it is not green.
