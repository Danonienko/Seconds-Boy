import { cloudflareTest, readD1Migrations } from "@cloudflare/vitest-plugin";
import { defineConfig } from "vite-plus";

export default defineConfig({
	test: {
		coverage: {
			// The default V8 provider isn't supported in workerd.
			provider: "istanbul",
			include: ["src/**/*.ts", "scripts/**/*.ts"],
			reporter: ["text", "html"],
			thresholds: { 100: true },
		},
		projects: [
			{
				// Must not contain node_modules. Otherwise Vitest loads itself twice and can't "find the runner"
				// when started from a lowercase drive letter (c:), as VS Code terminals on Windows often do.
				root: "test/node",
				plugins: [
					{
						// Vitest always sets import.meta.main to false and ignores a `define` for it.
						// This lets a test run a script's entry point by stubbing the isMainModule global.
						name: "stubbable-import-meta-main",
						enforce: "pre",
						transform: {
							filter: { id: /\/scripts\/[^/]+\.ts$/ },
							handler: (code) => ({
								code: code.replaceAll("import.meta.main", "globalThis.isMainModule"),
								map: null,
							}),
						},
					},
				],
				test: {
					name: "node",
					environment: "node",
					include: ["**/*.test.ts"],
				},
			},
			{
				// Keeps the real bot token in .env.local out of the tests.
				envDir: false,
				plugins: [
					cloudflareTest({
						config: true,
						remoteBindings: false,
						miniflare: { bindings: { DISCORD_BOT_TOKEN: "test-bot-token" } },
					}),
				],
				test: {
					name: "worker",
					include: ["test/worker/**/*.test.ts"],
					setupFiles: ["test/worker/setup/setup.ts"],
					// workerd can't resolve this CommonJS package's extensionless requires, so Vite bundles it first.
					deps: { optimizer: { ssr: { enabled: true, include: ["discord-api-types/v10"] } } },
					provide: { d1Migrations: await readD1Migrations("migrations") },
				},
			},
		],
	},
});
