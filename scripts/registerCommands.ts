import assert from "node:assert";
import { parseArgs } from "node:util";

import { register } from "discord-hono";

import features from "#app/features/index.ts";
import factory from "#app/init.ts";

import discordConfig from "../discord.config.ts";
import type { DiscordApp } from "../discord.config.ts";

const TOKEN_VARIABLE = "DISCORD_BOT_TOKEN";

function parseCliArgs() {
	const { values } = parseArgs({
		strict: true,
		options: {
			mode: { type: "string" },
			guild: { type: "string" },
		},
	});

	const { mode, guild } = values;

	assert(mode, "--mode must be provided");
	assert(guild, "--guild must be provided. Registering globally is not allowed");

	return {
		mode,
		guild,
	};
}

function parseEnv() {
	const token = process.env[TOKEN_VARIABLE];

	assert(token, `Variable ${TOKEN_VARIABLE} is either empty or missing`);

	return {
		token,
	};
}

function getApp(mode: string): DiscordApp {
	const app: DiscordApp | undefined = discordConfig.apps[mode];
	assert(app, `App not found for mode: ${mode}`);
	return app;
}

export default async function registerCommands(): Promise<number> {
	try {
		const args = parseCliArgs();
		const env = parseEnv();
		const app = getApp(args.mode);

		const response = await register(factory.getCommands([...features]), app.id, env.token, args.guild, {
			silent: false,
		});
		const body = await response.text();

		if (!response.ok) throw new Error(body);

		console.log(JSON.parse(body));
		return 0;
	} catch (error) {
		console.error(error instanceof Error ? error.message : error);
		return 1;
	}
}

if (import.meta.main) process.exitCode = await registerCommands();
