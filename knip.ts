import type { KnipConfig } from "knip"

export default {
	workspaces: {
		".": {
			// The inspectors are also invoked directly from the contributor docs.
			entry: ["correctly.config.ts", "scripts/*.node.ts"],
			project: ["*.ts", "scripts/**/*.ts"],
			ignoreDependencies: [
				// dprint loads these WASM plugins from paths in dprint.json.
				"@dprint/json",
				"@dprint/markdown",
				"@dprint/oxc",
				"@dprint/toml",
				"dprint-plugin-malva",
				"dprint-plugin-yaml",
			],
		},
		"packages/lasertag": {
			entry: [
				"breakage.config.ts",
				"src/cli/main.ts!",
				"src/eslint/plugin.ts!",
				"src/lsp/server.ts!",
				"src/refractor/index.ts!",
				"src/types/*.d.ts!",
				// The CLI bundles this entry separately when building a VSIX.
				"src/vscode/extension.ts!",
				// Examples and type-test fixtures are loaded outside the module graph.
				"examples/**/*.{ts,tsx}",
				"tests/public/types/fixtures/**/*.tsx",
			],
			project: [
				"*.ts",
				"src/**/*.ts!",
				"{benchmarks,examples,tests}/**/*.{ts,tsx}",
			],
			ignoreDependencies: [
				// Only consumers of the Solid 2 JSX declaration need this peer.
				"@solidjs/web",
				// The VSIX builder resolves the packaging CLI through a computed path.
				"@vscode/vsce",
				// Provided by the VS Code extension host.
				"vscode",
			],
			ignoreIssues: {
				// This fixture is typechecked against @types/react, never executed.
				"tests/public/types/fixtures/react/ProjectCard.tsx": ["unlisted"],
			},
		},
		"packages/overlake": {
			entry: [
				"scripts/*.node.ts",
				".storybook/{main,preview}.ts",
				"stories/**/*.stories.ts",
				// To be copied: each begins at its application.
				"templates/*/*.tsx",
				// The book, served by Vite from its one page.
				"book/{main.tsx,vite.config.ts}",
				// The sky viewer, served by Vite from its two pages.
				"skybox/*.ts",
				// Run by Node's own test runner, which no plugin knows to look for.
				"tests/unit/*.test.ts",
				// galley.md writes README.md from it, running what it imports.
				"README.mdx",
			],
			ignoreDependencies: [
				// The typeface, which src/segnavia.css imports.
				"@librefonts/segnavia",
			],
			project: [
				"*.{ts,mdx}",
				"{src,stories,templates,book,skybox,scripts,tests,examples,.storybook}/**/*.{ts,tsx}",
			],
		},
		"apps/disc-press": {
			entry: [
				"src/page/main.tsx!",
				"vite.server.config.ts",
				// Run by celilo, which has its own way to look for them.
				"celilo/scripts/*.ts",
				// Run by Node's own test runner, which no plugin knows to look for.
				"tests/unit/*.test.ts",
			],
			// It reads a finished disc back, where there is one to do so.
			ignoreBinaries: ["lsdvd"],
			project: ["*.ts", "src/**/*.{ts,tsx}!", "{celilo,tests}/**/*.ts"],
		},
	},
} satisfies KnipConfig
