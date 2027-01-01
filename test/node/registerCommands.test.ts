import assert from "node:assert";

import { PermissionFlagsBits, RouteBases, Routes } from "discord-api-types/v10";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import discordConfig from "../../discord.config.ts";
import registerCommands from "../../scripts/registerCommands.ts";

const GUILD_ID = "100000000000000001";
const VALID_ARGS = ["--mode=test", `--guild=${GUILD_ID}`];

const originalArgv = process.argv;
const fetchMock = vi.fn<typeof fetch>();
const consoleError = vi.spyOn(console, "error");

function setArgs(...args: Array<string>) {
	process.argv = ["node", "scripts/registerCommands.ts", ...args];
}

beforeEach(() => {
	setArgs(...VALID_ARGS);
	vi.stubEnv("DISCORD_BOT_TOKEN", "test-bot-token");
	vi.stubGlobal("fetch", fetchMock.mockRejectedValue(new Error("Unexpected outbound request")));
	vi.spyOn(console, "log").mockReturnValue();
	vi.spyOn(console, "info").mockReturnValue();
	consoleError.mockReturnValue();
});

afterEach(() => {
	process.argv = originalArgv;
	vi.unstubAllEnvs();
	vi.unstubAllGlobals();
	vi.resetAllMocks();
});

describe("registerCommands", () => {
	it("registers every command to the guild", async () => {
		fetchMock.mockResolvedValue(Response.json([]));

		expect(await registerCommands()).toBe(0);

		expect(fetchMock).toHaveBeenCalledOnce();
		const app = discordConfig.apps["test"];
		assert(app);
		const [url, init] = fetchMock.mock.lastCall ?? [];
		expect(url).toBe(RouteBases.api + Routes.applicationGuildCommands(app.id, GUILD_ID));
		expect(init).toMatchObject({ method: "PUT", headers: { Authorization: "Bot test-bot-token" } });
		expect(JSON.parse(String(init?.body))).toEqual([
			{ name: "ping", description: "Replies with Pong!" },
			{ name: "recommendation", description: "Write a recommendation" },
			{
				name: "configure",
				description: "Modify bot's configuration",
				default_member_permissions: PermissionFlagsBits.ManageGuild.toString(),
			},
		]);
	});

	it.each([
		{ problem: "--mode is missing", args: [`--guild=${GUILD_ID}`], message: "--mode must be provided" },
		{ problem: "--guild is missing", args: ["--mode=test"], message: "--guild must be provided" },
		{
			problem: "the mode has no app",
			args: ["--mode=staging", `--guild=${GUILD_ID}`],
			message: "App not found for mode: staging",
		},
		{ problem: "an option is unknown", args: [...VALID_ARGS, "--global"], message: "--global" },
	])("fails without calling Discord when $problem", async ({ args, message }) => {
		setArgs(...args);

		expect(await registerCommands()).toBe(1);
		expect(consoleError).toHaveBeenCalledWith(expect.objectContaining({ message: expect.stringContaining(message) }));
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it.each([undefined, ""])("fails without calling Discord when the token is %j", async (token) => {
		vi.stubEnv("DISCORD_BOT_TOKEN", token);

		expect(await registerCommands()).toBe(1);
		expect(consoleError).toHaveBeenCalledWith(
			expect.objectContaining({ message: expect.stringContaining("DISCORD_BOT_TOKEN") }),
		);
		expect(fetchMock).not.toHaveBeenCalled();
	});

	it("fails when Discord rejects the commands", async () => {
		const body = JSON.stringify({ message: "401: Unauthorized", code: 0 });
		fetchMock.mockResolvedValue(new Response(body, { status: 401 }));

		expect(await registerCommands()).toBe(1);
		expect(consoleError).toHaveBeenLastCalledWith(expect.objectContaining({ message: body }));
	});

	it("fails when Discord can't be reached", async () => {
		fetchMock.mockRejectedValue(new TypeError("fetch failed"));

		expect(await registerCommands()).toBe(1);
		expect(consoleError).toHaveBeenCalledWith(expect.objectContaining({ message: "fetch failed" }));
	});

	it("sets the exit code when run as a script", async () => {
		const originalExitCode = process.exitCode;
		vi.stubGlobal("isMainModule", true);
		vi.resetModules();
		setArgs();

		try {
			await import("../../scripts/registerCommands.ts");

			expect(process.exitCode).toBe(1);
		} finally {
			process.exitCode = originalExitCode;
		}
	});
});
