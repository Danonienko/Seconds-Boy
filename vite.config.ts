import workersLint from "@cloudflare/oxlint-config/vite-plus";
import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig({
	plugins: [cloudflare()],
	fmt: { useTabs: true, singleQuote: false, printWidth: 120, semi: true, sortImports: true },
	lint: {
		extends: [workersLint],
		env: workersLint.env,
		ignorePatterns: workersLint.ignorePatterns,
		options: { typeAware: true, typeCheck: true },
		overrides: [
			{
				// `import * as entrypoint` lets defineConfig infer the Worker's types.
				// cf only reads the entrypoint's path and doesn't load the module.
				files: ["cloudflare.config.ts"],
				rules: { "import/no-namespace": "off" },
			},
			{
				// Workers Logs captures console output from the Worker.
				files: ["src/**", "scripts/**"],
				rules: {
					"no-console": ["error", { allow: ["log", "warn", "error"] }],
				},
			},
		],
		rules: {
			curly: "off",
			"import/extensions": [
				"error",
				"always",
				{
					checkTypeImports: true,
					pattern: { ts: "always", js: "never" },
					pathGroupOverrides: [
						{ pattern: "[!.#]*", action: "ignore" },
						{ pattern: "[!.#]*/**", action: "ignore" },
					],
				},
			],
		},
	},
	server: {
		allowedHosts: [
			"seconds-boy-development.danonienko.dev",
			"seconds-boy-staging.danonienko.dev",
			"seconds-boy.danonienko.dev",
		],
	},
});
