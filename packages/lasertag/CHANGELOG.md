# lasertag

## 0.10.1

### Patch Changes

- bbe99ba: Resolve `styles.class` from CSS Module namespace imports with css-modules-content-mapper 0.4.0 so the CLI and editor can trace the class to its authored selector.

## 0.10.0

### Minor Changes

- 765786d: Analyze selectors that contain a comment; a comment used to hide the whole selector from analysis. Fails: `tool-bar.class { > em /* note */ {} }` in a component that renders no `em`, now reported as `dead-selector` and removed by `lasertag fix`. Blessed: delete the dead rule, or, when the element really is added at runtime, put `/* @lasertag-expect-error: <reason> */` on the line above it.
- 765786d: Stop the language server completing selectors that `selector-segment-without-tag` rejects. Fails: the bare `:hover`, `:focus-visible`, `::before` and `::after` completions at the start of a nested selector or after a combinator, and the bare `.class` completion at the top level, are no longer offered. Blessed: at the start of a nested selector, complete `&:hover`, which also replaces a `:` already typed; after `> `, complete the tag first and then its refinement, as in `> button:hover`; at the top level, complete `tool-bar.class`. After a colon, only refinements are offered, never tags.
- 765786d: Report `selector-segment-without-tag` for any selector segment that names no tag. These selectors were skipped without comment, so `lasertag check` now fails on modules that used to pass. Fails: `tool-bar.class { > [data-active] {} :hover {} }`. Blessed: start each segment with the tag it selects, and use `&` to qualify the parent: `tool-bar.class { > button[data-active] {} &:hover {} }`. A segment that comes before the root, as in `[data-theme="dark"] tool-bar.class {}`, selects an element outside the component and goes in `:global(...)`: `:global([data-theme="dark"]) tool-bar.class {}`. The message names the element when the render story identifies it, `lasertag fix` leaves these selectors alone, and neither `@lasertag-expect-error` nor `@lasertag-disable` suppresses the diagnostic.

### Patch Changes

- 765786d: Add the opt-in `attach-css-class-to-own-tag` ESLint rule, which requires an exported component's own-name root tag to carry `css.class`. Fails: `export function ToolBar() { return <tool-bar /> }`. Blessed: `import css from "./ToolBar.module.css"`, then `export function ToolBar() { return <tool-bar class={css.class} /> }`; `className={css.class}` passes too.
- 765786d: Fix tag completions for a selector with a comment above it. The comment was read as part of the selector, so typing `> ` on the line under `/* layout */` inside `tool-bar.class {}` completed nothing; it now completes the root's child tags, and the same holds inside a rule that has a comment above it. No completion that worked before is withdrawn.
- 765786d: Stop analyzing `@keyframes` offsets as selectors. `@keyframes fade { from { opacity: 0; } to { opacity: 1; } }` reported `from` and `to` as `dead-selector`, and `lasertag fix` deleted both steps; it now passes and is left alone. Fails: an `@lasertag-expect-error` written above `from` or `to` to excuse that report is now an `unused-expect-error`. Blessed: delete the directive, or let `lasertag fix` remove it.

## 0.9.1

### Patch Changes

- 4321a05: Support Solid 2 alongside Solid 1 with JSX custom-element declarations for `@solidjs/web` and render-story analysis for Solid 2 control flow.

## 0.9.0

### Minor Changes

- a18a4d1: Upgrade the development CSS Modules content mapper to 0.3.0 and locate its package metadata with Node's findPackageJSON API. Accept the historical public test fixture incompatibility caused by the mapper's new package exports; current CSS ownership contracts remain unchanged.

## 0.8.11

### Patch Changes

- 5a2248e: Remove unused internal helpers and redundant exports while preserving the public API and runtime behavior.

## 0.8.10

### Patch Changes

- e1146e8: Upgrade the language server state engine to atom.io 0.54.0.

## 0.8.9

### Patch Changes

- b53a534: Improve VS Code language server startup, shutdown, document synchronization, and file watcher cleanup by updating the language client and server to v11.

## 0.8.8

### Patch Changes

- 34e7ec5: Upgrade Lasertag's TypeScript runtime to 7.1.0-beta and reuse analysis sessions across files and edits. Refresh unresolved imports when dependencies are created or restored. Existing render-story APIs, CSS diagnostics, completions, and cleanup rules remain compatible.
- 34e7ec5: Log the VS Code extension version, selected server and TypeScript executable paths, actual native compiler version, and content mapper trust status at startup.
- 34e7ec5: Add Astro component navigation in trusted editor workspaces using @astrojs/ts-content-mapper registered for .astro in tsconfig.json. Go to Definition opens source targets, including aliased and namespace imports; Go to Declaration opens ambient declarations. Navigation starts on demand and reuses its session, including unsaved dependency edits. Astro render-story structure continues to come from the template parser, preserving CSS diagnostics, completions, and cleanup behavior.
- 34e7ec5: Resolve css.class to its authored stylesheet in CLI check and fix and the editor's CSS ownership view. Install css-modules-content-mapper and register it for .module.css in the top-level tsconfig.json contentMappers array; Astro files also need @astrojs/ts-content-mapper registered for .astro. Lasertag uses these registrations automatically in trusted projects, with no additional feature settings. Shared TypeScript analysis reuses project state across files and edits, and mapper failures fall back to ordinary analysis. Existing CSS diagnostics, completions, cleanup rules, and the .class-only contract are preserved. See docs/tooling-guide.md for setup and verification.

## 0.8.7

### Patch Changes

- 0a5f1f8: Support Preact 11 alongside Preact 10.

## 0.8.6

### Patch Changes

- 641135b: Upgrade comline to 0.9.0. Lasertag's native Nushell completions now require Nushell 0.116.0 or newer and use named completion inputs to avoid positional-input deprecation warnings. After upgrading, reinstall existing completions with `lasertag completion install nushell` or regenerate manually managed files with `lasertag completion nushell`, then open a new shell.

## 0.8.5

### Patch Changes

- c81d1d2: Respect React's explicit JSX children precedence over prop spreads using declared automatic JSX providers and verified direct React factory imports, including import aliases and lexical shadowing; avoid false ownership warnings for local components, fragments, and asserted roots while preserving conservative spread-only, Solid, and unknown-runtime analysis and documenting the supported detection boundary.

## 0.8.4

### Patch Changes

- 7c98dab: Support idiomatic Hono JSX with Hono-native custom-element types, render-story analysis for fragments and suspense/error boundaries, and CSS Module examples and guidance for server-rendered pages and HTMX fragments.

## 0.8.3

### Patch Changes

- 540e879: This patch fixes cases where `lasertag fix` and editor cleanup could remove styles for elements that still render. These examples come from the new [JSX runtime tests](https://github.com/jeremybanka/lasertag/blob/540e879d54369dff3f0ff1dcc575d76b5be90aea/packages/lasertag/tests/public/fixtures/jsx-cleanup-safety.ts) and [Solid tests](https://github.com/jeremybanka/lasertag/blob/540e879d54369dff3f0ff1dcc575d76b5be90aea/packages/lasertag/tests/public/fixtures/solid-switch.ts).

  Each example uses this CSS Module, imported as `css`:

  ```css
  app-panel.class {
  	> aside {
  		color: red;
  	}
  }
  ```

  **1. Children passed through props keep their styles.**

  JSX can supply children through a prop:

  ```tsx
  export function AppPanel() {
  	return <app-panel class={css.class} children={<aside />} />
  }
  ```

  **Previously:** Lasertag could treat the self-closing element as empty and delete the `> aside` rule.

  **Now:** It accounts for the `children` prop and preserves the rule. Children supplied through a spread are covered too.

  **2. Spreading an element’s props no longer hides its CSS Module class.**

  Extracting shared props is enough to encounter this case:

  ```tsx
  const rootProps = { class: css.class }

  export function AppPanel() {
  	return (
  		<>
  			<app-panel class={css.class}>
  				<span />
  			</app-panel>
  			<app-panel {...rootProps}>
  				<aside />
  			</app-panel>
  		</>
  	)
  }
  ```

  **Previously:** Lasertag could recognize only the first element as belonging to the stylesheet. Because that element contained no `<aside>`, cleanup deleted its styles.

  **Now:** A class supplied through a spread remains a possible attachment to the stylesheet, so cleanup preserves the rule.

  **3. A default component isn’t mistaken for its loading state.**

  A file can export its main component alongside a named helper:

  ```tsx
  // AppPanel.tsx
  export default () => (
  	<app-panel class={css.class}>
  		<aside />
  	</app-panel>
  )

  export function LoadingPanel() {
  	return (
  		<app-panel class={css.class}>
  			<span />
  		</app-panel>
  	)
  }
  ```

  **Previously:** Lasertag could overlook the default export, analyze `LoadingPanel`, and delete CSS needed by the main component.

  **Now:** It retains the default component’s identity. The fix also protects default exports passed through custom wrappers.

  **4. Solid control-flow children are recognized as locally authored content.**

  ```tsx
  import { Switch, Match } from "solid-js"

  export function AppPanel() {
  	return (
  		<app-panel class={css.class}>
  			<Switch
  				children={
  					<Match when={true}>
  						<aside />
  					</Match>
  				}
  			/>
  		</app-panel>
  	)
  }
  ```

  **Previously:** The explicit `children` prop could be overlooked, putting the live rule at risk.

  **Now:** Lasertag recognizes the rendered `<aside>` and preserves its styles without a false ownership warning—just as when the `<Match>` is written inside the `<Switch>` body.

  When a custom wrapper, untyped `.map()` call, or class spread leaves the rendered structure uncertain, cleanup may now retain more CSS. Supported array maps and framework wrappers still receive precise analysis.
- ede5050: Document that innerHTML and dangerouslySetInnerHTML are outside Lasertag's analysis guarantees, including CSS cleanup.

## 0.8.2

### Patch Changes

- 43e0b73: Add shell completion and explicit completion installation for Bash, Zsh, Fish, Nushell, and Carapace, with command, option, value, file, and directory suggestions. Warn on stderr about unknown or misplaced options while preserving JSON output and successful exit codes. Upgrade Comline, support literal targets after --, and preserve command-prefixed CLI helper input.

## 0.8.1

### Patch Changes

- 6c803b3: Update CLI tests to pass full runtime argument arrays, matching real command invocations and supporting both comline 0.5.4 and 0.6.0.

## 0.8.0

### Minor Changes

- 1dce8ee: Replace the sibling `@lasertag-own-subtree` annotation with the opening-tag `@lasertag-adopt-subtree` directive, including migration diagnostics for the retired syntax.

## 0.7.2

### Patch Changes

- e7c7a53: Warn at `@lasertag-own-subtree` JSX comments when adoption syntax, placement, or implementation evidence is invalid, including directives nested in supported Solid control flow.

## 0.7.1

### Patch Changes

- 67d81e3: Add zero-runtime, instance-local `@lasertag-own-subtree` annotations that validate consumer CSS against resolvable imported-component render stories, including original JSX or TSX discovered through declaration source maps, while preserving nested ownership boundaries and reporting unavailable adoption evidence.

## 0.7.0

### Minor Changes

- cef242f: License Lasertag under the Mozilla Public License 2.0 and include the license in npm and VSIX distributions.

## 0.6.7

### Patch Changes

- 53189a6: Keep imported component root evidence stable across CLI worker counts and prior files analyzed by a reused TypeScript session.

## 0.6.6

### Patch Changes

- fbf69eb: Resolve imported component roots from implementation AST evidence, distinguish verified foreign-root matches from grouped opaque-root collision risks, and preserve explicit intrinsic-root assertions without inferring DOM from component names.
- 33b1282: Restore ownership-boundary warnings when an unknown component root can match a selector path that also has a concrete locally owned match.

## 0.6.5

### Patch Changes

- 1cc6802: Treat syntactically primitive Astro expressions as non-structural content so descendant selectors do not receive incorrect ownership warnings.

## 0.6.4

### Patch Changes

- 2ac9f36: Keep unknown JSX member-expression siblings from tainting selector paths rendered by components defined in the same module.

## 0.6.3

### Patch Changes

- c28064e: Avoid ownership-warning cascades when an unknown imported component root is beside a concrete locally owned direct-child selector path.

## 0.6.2

### Patch Changes

- 0cc80de: Recognize standard intrinsic tag-named JSX component namespaces as addressable foreign roots while preserving ownership warnings below them.

## 0.6.1

### Patch Changes

- 2de12cd: Fix expect-error directives on selector-list branches and add explained, diagnostic-scoped disable and enable regions with redundant-directive diagnostics.

## 0.6.0

### Minor Changes

- 13b8612: Report `selector-crosses-ownership-boundary` when CSS Module selectors can style children, render props, slots, or imported component DOM; analyze universal selectors structurally; and keep recognized portals outside the component's descendant story. This can surface warnings for selectors that earlier releases treated as inconclusive.

## 0.5.4

### Patch Changes

- bcc46d0: Improve Solid JSX render-story analysis by lowering imported control-flow, boundary, suspense, hydration, and dynamic components into their possible DOM branches.

## 0.5.3

### Patch Changes

- 860ed37: Collapse structurally equivalent sibling subtrees and duplicate possibilities in CLI and editor render story views.

## 0.5.2

### Patch Changes

- e82407f: Add a VS Code Render Story Activity Bar view with expanded complete parallel possibilities, aligned status icons and colors, CSS and source navigation, merged unreachable selector branches at their closest story location, and inline expect-error explanations.

## 0.5.1

### Patch Changes

- 1c77670: Group `lasertag check` warnings by CSS Module, show source-attached explanations with one line of surrounding context for up to ten affected files, and finish stylish output with a color-aware accounting summary. Add `--max-files` to choose another detail limit or show every affected file. Add `--show-story` for an opt-in view of the closest structural render possibilities, including a red `✕ you are here` branch where each dead selector expected to land.

## 0.5.0

### Minor Changes

- c48851c: Add Astro render story extraction and recognize same-named `.astro` files as CSS
  Module neighbors in the CLI, LSP, and VS Code extension. Report an error when
  both `.astro` and `.tsx` neighbors exist. Add LSP analysis summaries and debug
  traces for render-source resolution, normalized render stories, and selector
  reachability, and surface render-story analysis failures as editor errors.
  Preserve explicit children passed through Astro layout components and scope
  PascalCase component uncertainty beneath their Lasertag-conventional custom
  roots.
- c48851c: Discover render-story ownership roots from `css.class` attachments in TSX and
  Astro sources, excluding wrappers and unrelated sibling branches before CSS
  selector reachability analysis. Keep reachability unknown when no attachment is
  discoverable, leaving attachment convention errors to ESLint.

  Reuse unchanged render-source snapshots and selector reachability results across
  LSP diagnostics and analysis tracing, avoiding duplicate Astro/TSX parsing while
  retaining the detailed discovery trace.

## 0.4.4

### Patch Changes

- 9945588: Changed the Lasertag logo to work better at tiny scale. Now the four-pointed 'reticle' or 'light splash' around the central dot is less bulky and prominent.

## 0.4.3

### Patch Changes

- d1ecdc3: Add explained `@lasertag-expect-error` directives for expected CSS reachability diagnostics, stale-directive cleanup, and CSS comment autocomplete.

## 0.4.2

### Patch Changes

- 6b3f126: Document how to use Refractor, the CLI, the LSP, and the bundled VS Code extension, and clarify component tag-name guidance for exported and local components.
- b21a9aa: Build working VSCode extensions from installed Lasertag packages and resolve VSIX
  output directories from the directory where the CLI was invoked.

## 0.4.1

### Patch Changes

- 7bdd982: Run the CLI and language server when package managers launch their binaries
  through symlinked package paths.

## 0.4.0

### Minor Changes

- 2471aae: Implement `lasertag fix` with parallel dead-selector cleanup and Takua Chronicle
  progress output. Run both `check` and `fix` through a shared work-stealing
  scheduler, and make check warnings easier to scan with compact, colocated CSS
  source regions. Reuse one native TypeScript analysis session per worker to avoid
  restarting the parser for every component.

## 0.3.2

### Patch Changes

- 530513c: Clarify the consumer-facing agent guidance by moving project maintenance instructions out of the published package guidance.

## 0.3.1

### Patch Changes

- 5503ed1: Publish sourcemaps for bundled runtime code and declaration sourcemaps for the
  typed library entrypoints. The package now emits JavaScript maps for CLI, LSP,
  ESLint plugin, and refractor code while limiting generated declarations to the
  importable APIs that benefit from them.

## 0.3.0

### Minor Changes

- 822299d: Reshape the CLI around explicit `check`, `fix`, and `vsix` commands. Previously,
  bare `lasertag` validated CSS modules, `--fix` selected the cleanup stub, and
  `--vscode-install` installed a prebuilt VS Code extension artifact.

  Now, bare `lasertag` prints help, `lasertag check` validates CSS modules,
  `lasertag fix` keeps the existing cleanup stub, and `lasertag vsix` builds a
  current-platform VS Code extension from the installed SDK before installing it
  into the requested editor command.

### Patch Changes

- 822299d: Add a configurable TypeScript 7 native executable path for CLI validation and
  the VS Code extension. The extension exposes `lasertag.typescript.sdk.path` and
  forwards the resolved value to the language server as
  `LASERTAG_TYPESCRIPT_SDK_PATH`.
- 822299d: Bundle the TypeScript 7 JavaScript SDK into the VS Code language server bundle
  and package only the current platform's native TypeScript executable on disk.
  Empty `lasertag.typescript.sdk.path` settings now use that bundled native
  executable by default.

## 0.2.1

### Patch Changes

- 6bde285: Build the bundled VS Code extension entrypoint as ESM/MJS instead of CommonJS.

## 0.2.0

### Minor Changes

- 81f2086: Add the Refractor library for extracting TSX render stories and finding unreachable CSS Module selectors.
- 81f2086: Add the Lasertag LSP server for editor diagnostics powered by the shared Refractor library.
- 81f2086: Add the `lasertag` CLI for validating CSS Modules, stubbing fix mode, and installing the bundled VSCode extension from npm.
- 81f2086: Add the bundled Lasertag VSCode extension submodule with configurable LSP diagnostics for unreachable CSS Module selectors.

## 0.1.6

### Patch Changes

- aac890d: Add a `checkAllComponentFunctions` option to `render-tag-with-own-name` for checking local PascalCase component functions in addition to exported components.

## 0.1.5

### Patch Changes

- 2f79097: Improve ESLint rule diagnostics by including the specific expected CSS module import, CSS module binding, component export, or rendered root tag.

## 0.1.4

### Patch Changes

- 4db71e5: Tighten `render-tag-with-own-name` so exported components must return JSX whose outermost tag matches the component name, with no native form-control exception.
- b151a73: Report `name-imported-css-module-as-css` diagnostics on the offending import specifier name when one is provided.
- b151a73: Report `export-own-component-only` diagnostics on offending exported identifiers and clarify the rule message.
- b151a73: Report `header-main-footer-as-group` diagnostics on the offending JSX tag name instead of the whole element.
- b151a73: Report `render-tag-with-own-name` diagnostics on the mismatched JSX tag name instead of the whole returned element.
- 4db71e5: Update `render-tag-with-own-name` to validate every return path inside exported components, including returns nested in `if`, `switch`, and loop control flow.

## 0.1.3

### Patch Changes

- bff3c8a: Add an ESLint rule that restricts CSS module import member access to `class`.

## 0.1.2

### Patch Changes

- adc46f2: Recommend the ESLint plugin from AGENTS.md so agents can enforce conventions during onboarding.

## 0.1.1

### Patch Changes

- d9d6e7a: 🐛 The initial release accidentally bundled @eslint/core. This release does not.
