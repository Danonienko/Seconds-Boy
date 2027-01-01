import { bindings, defineConfig } from "cf/config";

import discordConfig from "./discord.config.ts";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

export default defineConfig(({ mode, isPreview }) => {
	const app = isPreview ? discordConfig.apps["preview"] : discordConfig.apps[mode ?? "development"];

	return {
		worker: {
			name: "seconds-boy",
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
					isPreview
						? { name: "seconds-boy-staging", id: "f4521dd9-0a36-4be9-853f-1d0265c8fce8" }
						: { name: "seconds-boy", id: "d8476552-ad7d-46ec-94e0-4fb10224a960" },
				),
			},

			domains: [
				{
					hostname: "seconds-boy.danonienko.dev",
					production: true,
					previews: true,
				},
			],
			workersDev: false,
			previewUrls: false,
		},
	};
});
