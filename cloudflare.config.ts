import { bindings, defineConfig } from "cf/config";

import discordConfig from "./discord.config.ts";
import type { DiscordApp } from "./discord.config.ts";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode }) => {
	const isStaging = mode === "staging";
	const app: DiscordApp | undefined = mode ? discordConfig.apps[mode] : discordConfig.apps["development"];

	return {
		worker: {
			name: isStaging ? "seconds-boy-staging" : "seconds-boy",
			compatibilityDate: "2026-12-17",
			entrypoint,
			observability: {
				enabled: true,
				logs: { enabled: true },
				traces: { enabled: true, headSamplingRate: 0.05 },
				issues: { enabled: true },
			},
			env: {
				DISCORD_BOT_TOKEN: bindings.secret(),
				DISCORD_APP_ID: bindings.text(app.id),
				DISCORD_APP_PUBLIC_KEY: bindings.text(app.publicKey),
				DATABASE: bindings.d1(
					isStaging
						? { name: "seconds-boy-staging", id: "f4521dd9-0a36-4be9-853f-1d0265c8fce8" }
						: { name: "seconds-boy", id: "d8476552-ad7d-46ec-94e0-4fb10224a960" },
				),
			},

			domains: [isStaging ? "seconds-boy-staging.danonienko.dev" : "seconds-boy.danonienko.dev"],
			workersDev: false,
			previewUrls: false,
		},
	};
});
