# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Seconds Boy is a Discord bot that runs as a Cloudflare Worker. Discord sends each interaction to the Worker over HTTP; there is no gateway connection. It is built on `discord-hono`.

## Commands

The toolchain is Vite+ (`vp`, which wraps Vitest, Oxlint and Oxfmt) and the `cf` CLI, not Wrangler.

```sh
npm run dev            # local dev server
npm run check          # regenerate Worker types, then check formatting, lint and types
npm run format         # fix formatting
npm test               # run all tests once
npm run test:coverage  # same, with coverage; HTML report in coverage/

npx vp test --project node                              # one project: node or worker
npx vp test test/worker/features/configure.test.ts      # one file
npx vp test -t "preselects the saved channel"           # by test name

npm run deploy         # production
npm run preview        # preview deployment, with secrets from .env.preview
```

`npm run register-commands:dev`, `:preview` and `:prod` send the slash command definitions to Discord. Run the matching one after adding a command or changing its definition; deploying does not do it. Registering globally is deliberately not allowed, so `:prod` needs a guild: `npm run register-commands:prod -- --guild=<id>`.

D1 migrations live in `migrations/`. `cf d1 migrations apply <database-id>` takes the database ID from `cloudflare.config.ts`, not its name, and **changes the remote database unless `--local` is passed**.

## Architecture

**Features.** `src/index.ts` exports the Discord app that `src/app/index.ts` builds from the array in `src/app/features/index.ts`. A feature is one or more handlers made with `factory.command`, `factory.component` or `factory.modal`, using the shared factory in `src/app/init.ts`. A handler that isn't in that array never runs. `scripts/registerCommands.ts` reads the same array, so it also decides which commands get registered.

Interactions are routed by command name or by the `custom_id` of a component or modal, so those must be unique across features. Submitted modal fields are available as `c.var[<field custom_id>]`.

**The script runs in plain Node, without a build.** `scripts/registerCommands.ts` imports the features directly through Node's type stripping. Anything a feature imports at load time must therefore also load in Node: no top-level `cloudflare:*` imports, and only erasable TypeScript syntax.

**Environments.** `discord.config.ts` holds one Discord app (ID and public key) per mode: `development`, `preview`, `production` and `test`. `cloudflare.config.ts` picks the app and the D1 database from the mode; previews use a separate staging database. `DISCORD_BOT_TOKEN` is the only secret and comes from `.env.local`, `.env.preview` or `.env.production`. The `Env` type is generated from `cloudflare.config.ts` into `.cloudflare/types` (not in git), so run `npm run check` after changing bindings.

**Per-server settings** are stored in the `guild_config` table. `/configure` writes them, and `/recommendation` reads them through `features/configure/database.ts`.

## Tests

`vitest.config.ts` defines two projects because the code runs in two runtimes: `node` (`test/node/`) for `scripts/`, and `worker` (`test/worker/`, laid out like `src/app/`) for `src/`, which runs in workerd.

Always run tests with coverage (`npm run test:coverage`). It fails below 100%, so run the whole suite: a filtered run with coverage always fails. If anything is uncovered, including branches, add or fix tests to cover it.

Coverage uses Istanbul because workerd doesn't support Vitest's default V8 provider. Don't switch it.

In `worker` tests:

- Send interactions with `sendInteraction` from `test/helpers/interactions.ts`. It signs them with the `test` app's key, so requests go through real signature verification.
- `test/worker/setup/setup.ts` applies the real migrations to a local D1 database before each test and resets it afterwards. It also makes `fetch` reject, so a test that expects a Discord API call must mock the response.
- Create mocked responses inside `mockImplementation`, not with `mockResolvedValue`. workerd doesn't let the Worker's request read a body created outside it.
- A CommonJS dependency that workerd fails to resolve needs to be added to `deps.optimizer.ssr.include`, as `discord-api-types/v10` is.

## Conventions

- Use `discord-api-types/v10` for Discord enums, routes, CDN URLs and permission flags instead of declaring your own constants.
- Import with explicit `.ts` extensions. `#app/*` maps to `src/app/*`.
- Always commit in logical chunks, one self-contained change per commit, never everything in one big commit.
- Commit messages follow Conventional Commits (`feat:`, `fix:`, `chore:`). Ignore the plain style on the older branches (`main`, `worker-v2`, `worker-v3`).
