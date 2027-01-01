import { env } from "cloudflare:workers";
import {
	ChannelType,
	ComponentType,
	InteractionResponseType,
	MessageFlags,
	SelectMenuDefaultValueType,
} from "discord-api-types/v10";
import { describe, expect, it, vi } from "vitest";

import { getRecommendationChannel, setRecommendationChannel } from "#app/features/configure/database.ts";
import constants from "#app/lib/constants.ts";

import {
	channelSelectInteraction,
	CHANNEL_ID,
	commandInteraction,
	GUILD_ID,
	sendInteraction,
} from "../../helpers/interactions.ts";

const OTHER_GUILD_ID = "100000000000000009";
const OTHER_CHANNEL_ID = "200000000000000009";

// Drizzle wraps the error from D1, so the reason for the failure is in its cause.
const NO_SUCH_TABLE = expect.objectContaining({
	cause: expect.objectContaining({ message: expect.stringContaining("no such table") }),
});

function configPanel(selectedChannelIds: Array<string>) {
	return {
		flags: MessageFlags.Ephemeral | MessageFlags.IsComponentsV2,
		components: [
			{
				type: ComponentType.Container,
				components: [
					{ type: ComponentType.TextDisplay, content: expect.stringContaining("Recommendation Channel") },
					{
						type: ComponentType.ActionRow,
						components: [
							{
								type: ComponentType.ChannelSelect,
								custom_id: "recommendation-channel",
								channel_types: [ChannelType.GuildText, ChannelType.GuildForum],
								default_values: selectedChannelIds.map((id) => ({
									id,
									type: SelectMenuDefaultValueType.Channel,
								})),
							},
						],
					},
				],
			},
		],
	};
}

describe("recommendation channel storage", () => {
	it("returns no channel for a server without configuration", async () => {
		expect(await getRecommendationChannel(env.DATABASE, GUILD_ID)).toEqual({
			channelId: undefined,
			channelType: undefined,
		});
	});

	it("overwrites a server's channel without affecting other servers", async () => {
		const textChannel = {
			recommendationChannelId: CHANNEL_ID,
			recommendationChannelType: ChannelType.GuildText,
		} as const;
		await setRecommendationChannel(env.DATABASE, { guildId: GUILD_ID, ...textChannel });
		await setRecommendationChannel(env.DATABASE, { guildId: OTHER_GUILD_ID, ...textChannel });
		await setRecommendationChannel(env.DATABASE, {
			guildId: GUILD_ID,
			recommendationChannelId: OTHER_CHANNEL_ID,
			recommendationChannelType: ChannelType.GuildForum,
		});

		expect(await getRecommendationChannel(env.DATABASE, GUILD_ID)).toEqual({
			channelId: OTHER_CHANNEL_ID,
			channelType: ChannelType.GuildForum,
		});
		expect(await getRecommendationChannel(env.DATABASE, OTHER_GUILD_ID)).toEqual({
			channelId: CHANNEL_ID,
			channelType: ChannelType.GuildText,
		});
	});
});

describe("/configure", () => {
	it("shows an empty select when no channel is set", async () => {
		const response = await sendInteraction(commandInteraction("configure"));

		expect(await response.json()).toEqual({
			type: InteractionResponseType.ChannelMessageWithSource,
			data: configPanel([]),
		});
	});

	it("preselects the saved channel", async () => {
		await setRecommendationChannel(env.DATABASE, {
			guildId: GUILD_ID,
			recommendationChannelId: CHANNEL_ID,
			recommendationChannelType: ChannelType.GuildText,
		});

		const response = await sendInteraction(commandInteraction("configure"));

		expect(await response.json()).toEqual({
			type: InteractionResponseType.ChannelMessageWithSource,
			data: configPanel([CHANNEL_ID]),
		});
	});

	it("refuses to run outside a server", async () => {
		const response = await sendInteraction(commandInteraction("configure", {}));

		expect(await response.json()).toMatchObject({
			data: { flags: MessageFlags.Ephemeral, content: constants.Responses.RUN_IN_SERVER },
		});
	});

	it("reports a database failure", async () => {
		const consoleError = vi.spyOn(console, "error").mockReturnValue();
		await env.DATABASE.exec("DROP TABLE guild_config");

		const response = await sendInteraction(commandInteraction("configure"));

		expect(await response.json()).toMatchObject({
			data: {
				flags: MessageFlags.Ephemeral,
				content: "There was an error querying database for server config",
			},
		});
		expect(consoleError).toHaveBeenCalledWith(NO_SUCH_TABLE);
	});
});

describe("recommendation channel select", () => {
	it.each([
		{ kind: "text", type: ChannelType.GuildText },
		{ kind: "forum", type: ChannelType.GuildForum },
	])("saves a $kind channel and updates the panel", async ({ type }) => {
		const response = await sendInteraction(
			channelSelectInteraction("recommendation-channel", { id: CHANNEL_ID, type }),
		);

		expect(await response.json()).toEqual({
			type: InteractionResponseType.UpdateMessage,
			data: configPanel([CHANNEL_ID]),
		});
		expect(await getRecommendationChannel(env.DATABASE, GUILD_ID)).toEqual({
			channelId: CHANNEL_ID,
			channelType: type,
		});
	});

	it("refuses to run outside a server", async () => {
		const response = await sendInteraction(
			channelSelectInteraction("recommendation-channel", { id: CHANNEL_ID, type: ChannelType.GuildText }, {}),
		);

		expect(await response.json()).toMatchObject({
			data: { flags: MessageFlags.Ephemeral, content: "Choose a channel in a server" },
		});
	});

	it("reports a database failure", async () => {
		const consoleError = vi.spyOn(console, "error").mockReturnValue();
		await env.DATABASE.exec("DROP TABLE guild_config");

		const response = await sendInteraction(
			channelSelectInteraction("recommendation-channel", { id: CHANNEL_ID, type: ChannelType.GuildText }),
		);

		expect(await response.json()).toMatchObject({
			type: InteractionResponseType.ChannelMessageWithSource,
			data: {
				flags: MessageFlags.Ephemeral,
				content: "There was an error saving configuration to the database",
			},
		});
		expect(consoleError).toHaveBeenCalledWith(NO_SUCH_TABLE);
	});
});
