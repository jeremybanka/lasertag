# Repository commands

Run these commands from the repository root with `pnpm run <command>`. `mise.toml` selects the toolchain. Package-level commands keep the same meaning while narrowing their scope.

Following the [mise Node.js cookbook](https://mise.jdx.dev/mise-cookbook/nodejs.html#add-node-modules-binaries-to-the-path), mise adds the repository root’s `node_modules/.bin` to `PATH`. With shell activation or `mise exec -- <tool>`, installed dependency CLIs are available from the root and package directories.

| Command             | Contract                                                                                                           |
| ------------------- | ------------------------------------------------------------------------------------------------------------------ |
| `fmt`               | Apply the repository formatting policy.                                                                            |
| `check:fmt`         | Validate formatting without rewriting maintained files; language-specific validators are listed below.             |
| `check`             | Run every static check listed below. Generated prerequisites and caches may be written; source fixes are explicit. |
| `test`              | Run the normal test suite once and return a failing status when tests fail.                                        |
| `test:breakage`     | Replay the latest released public consumer contracts against current source.                                       |
| `test:breakage:npm` | Build and pack Lasertag, then test its public API with the pinned Solid 1 and Solid 2 peer environments.           |
| `test:watch`        | Watch the available interactive test suites.                                                                       |
| `build`             | Build distributable artifacts.                                                                                     |
| `change`            | Author pending release notes.                                                                                      |
| `release:version`   | Prepare versions and release metadata without publishing.                                                          |
| `release:publish`   | Build as required by the release pipeline and publish packages.                                                    |
| `workflows:update`  | Update pinned workflow tooling references.                                                                         |

## Test execution

CI runs `test` in four shards, each with at most two test workers because integration tests also start native compilers and content mapper processes. Reproduce one shard with `pnpm --filter lasertag run test --shard=1/4`. The aggregate `Vitest` check requires every shard to pass, including when a shard fails or is canceled. `test:breakage` retains the complete public compatibility suite and uses the same worker limit.

The Breakage job also runs `test:breakage:npm`. It uses the npm lockfiles in
`packages/lasertag/peer-environments/` to install each Solid toolchain and checks
the packed Lasertag declarations and CSS reachability against compiled SSR.

The Overlake job runs that package's two suites. `pnpm --filter overlake run test` runs its unit tests under Node's own test runner and needs no browser, so the root `test` includes it. `pnpm --filter overlake run test:stories` builds Storybook, serves the build and drives the stories with Playwright in Chromium; it stays out of `test` because it needs a browser, which `pnpm --filter overlake exec playwright install chromium` installs. Outside CI it uses a Storybook already running on port 6006 instead of building one.

Tests that compare multiple real CLI or LSP sessions have an explicit 20-second scenario budget. Individual process and request deadlines, assertions, and production mapper timeouts remain unchanged; retries are not enabled.

## Static checks

- `check:correctly`: `correctly check --offline`, validating configuration against the committed schema snapshots.

- `check:docs`: `vp run -r check:docs`, failing when a README that galley.md writes from its `README.mdx` is missing or stale.
- `check:eslint`: `vp run -r check:eslint`.
- `check:fmt`: `dprint check`.
- `check:vp`: `vp check --no-fmt`.
- `check:spelling`: `cspell .`.
- `check:unused`: `knip`.
- `check:unused:production`: `knip --production`.

`check:vp` runs linting and TypeScript typechecking through Vite Plus with `lint.options.typeAware` and `lint.options.typeCheck` enabled. `check:fmt` handles formatting separately.

## Unused-code checks

Run `pnpm run check:unused` to find unused files, exports, types, and dependencies across the workspace. Run `pnpm run check:unused:production` to analyze production source without tests, examples, benchmarks, or contributor scripts keeping it reachable. Both checks participate in `check` and return a failing status when findings remain. Neither command automatically deletes code.

CI runs both commands in a dedicated `Knip` job alongside the other static checks.

`knip.ts` declares the CLI, ESLint plugin, LSP, refractor API, published type declarations, and separately bundled VS Code extension as production entrypoints. Public entrypoint exports remain available to consumers even when this repository does not import them. The configuration also accounts for directly invoked inspectors, published examples, type-test fixtures, formatter WASM plugins, and dependencies loaded through computed paths or supplied by the extension host.

Review findings before removing code. An unused export may only need its `export` keyword removed. The platform-target resolver and Astro navigation analyzer remain exported for private tests and carry `@internal` tags so production mode ignores those exports; the normal check still verifies their usage. Knip analyzes source reachability; it does not measure which statements survive tree shaking or how much space they occupy in a bundle.

## Experimental Astro benchmark

The Astro and CSS benchmarks use the Lasertag website corpus, maintained separately from the package. If it is absent from this checkout, set `LASERTAG_BENCHMARK_SITE_PATH` to an installed `apps/lasertagcss.com` directory from a website checkout. The commands copy its authored inputs into a temporary project and leave the original files untouched.

Run `pnpm --silent --filter lasertag benchmark:astro --runExternalCode --iterations 10` to compare template analysis with the official Astro content mapper on an isolated copy of the website. The command executes the pinned development mapper and writes JSON results to stdout. See the [Astro validation notes](../packages/lasertag/docs/astro-support-plan.md#official-mapper-validation) for scope, correctness assertions, and interpretation.

## CSS ownership benchmark

Run `pnpm --silent --filter lasertag benchmark:css --runExternalCode --iterations 5` to resolve class attachments through the pinned development CSS and Astro mappers in an isolated copy of the website. It checks stories, CSS diagnostics, completion results, cleanup ranges, and authored declaration locations, then writes coverage and timing samples as JSON to stdout. It also measures at least thirty samples each of unchanged requests, unique TSX/Astro edits, import renames, unsaved CSS edits, and alternating edited documents. The [CSS mapper validation notes](../packages/lasertag/docs/render-story-css-validation-plan.md#css-mapper-ownership-analysis) describe the evidence and its limits. For the shipped integration, run `pnpm lasertag check --format=json` or `pnpm lasertag fix` in a configured trusted project. The development inspector `node scripts/inspect-css-ownership.node.ts --runExternalCode path/to/AppPanel.tsx` (or `.astro`) also exposes the raw evidence. These commands execute project-configured mappers; ordinary analysis remains unchanged.

## Migration

Use `check:fmt` for formatting validation and `check:<tool>` for static checks. Use the canonical commands directly; superseded names have been removed.

## Configuration validation

Run `pnpm run check:correctly` for the same offline validation used by the `Check / Correctly` CI job. Correctly's associations in `correctly.config.ts` cover repository tooling; TypeScript and editor settings receive JSONC syntax checks. Fixture directories, downloaded corpus providers, generated corpus reports, and package-manager lockfiles are excluded.

Commit the entire `.correctly/` directory, including its lock and schema snapshots. Formatters exclude this directory because changing snapshot bytes invalidates their digests. After intentionally changing associations, run `pnpm exec correctly schemas pull --all`, review the snapshot diff, and rerun the check. For an upstream schema refresh, use `pnpm exec correctly schemas pull --association 'Dprint'` (or another association name). Renovate refreshes only the relevant remote associations after dependency installation. Package-local schemas follow their installed dependency versions.

Editors use the same configuration and snapshots. For VS Code, run `pnpm exec correctly vsix` to build and install the extension matching the installed package. Other LSP clients can run `node_modules/.bin/correctly-lsp --stdio`. Trust the workspace before enabling executable TypeScript configuration.

The initial Renovate snapshot is inherited byte-for-byte from atom.io's reviewed `renovate@44.148.4` snapshot, preserving its digest and discovery metadata. The current upstream schema incorrectly rejects the `installTools` tool names; refreshing Renovate may expose that regression until upstream fixes it. Remote schema downloads permit up to 8 MiB because the current Renovate schema exceeds Correctly's default 2 MiB limit.
