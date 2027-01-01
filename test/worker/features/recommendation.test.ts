import { env } from "cloudflare:workers";
import {
	CDNRoutes,
	ChannelType,
	ComponentType,
	ImageFormat,
	InteractionResponseType,
	MessageFlags,
	RouteBases,
	Routes,
	TextInputStyle,
} from "discord-api-types/v10";
import { describe, expect, it, vi } from "vitest";

import { setRecommendationChannel } from "#app/features/configure/database.ts";
import constants from "#app/lib/constants.ts";

import {
	CHANNEL_ID,
	commandInteraction,
	GUILD_ID,
	modalInteraction,
	sendInteraction,
} from "../../helpers/interactions.ts";

const USER = {
	id: "300000000000000003",
	username: "nick.valentine",
	global_name: "Nick Valentine",
	avatar: "useravatar",
};
const MEMBER = { user: USER, nick: "Detective", avatar: null };

const TEXT_CHANNEL = {
	guildId: GUILD_ID,
	recommendationChannelId: CHANNEL_ID,
	recommendationChannelType: ChannelType.GuildText,
} as const;

// Drizzle wraps the error from D1, so the reason for the failure is in its cause.
const NO_SUCH_TABLE = expect.objectContaining({
	cause: expect.objectContaining({ message: expect.stringContaining("no such table") }),
});

function submitRecommendation(context: object = { guild_id: GUILD_ID, member: MEMBER }) {
	return sendInteraction(
		modalInteraction(
			"recommendation",
			{ "recommendation-title": "Fallout 4", "recommendation-description": "Another settlement needs your help" },
			context,
		),
	);
}

// workerd only lets the request that created a response read its body, so it has to be created on call.
function mockDiscordResponse(body: object, init?: ResponseInit) {
	return vi.mocked(fetch).mockImplementation(async () => Response.json(body, init));
}

function ephemeral(content: string) {
	return {
		type: InteractionResponseType.ChannelMessageWithSource,
		data: { flags: MessageFlags.Ephemeral, content },
	};
}

describe("/recommendation", () => {
	it("opens the modal when a channel is set", async () => {
		await setRecommendationChannel(env.DATABASE, TEXT_CHANNEL);

		const response = await sendInteraction(commandInteraction("recommendation"));

		expect(await response.json()).toEqual({
			type: InteractionResponseType.Modal,
			data: {
				custom_id: "recommendation",
				title: "Write a Recommendation",
				components: [
					{
						type: ComponentType.Label,
						label: "Title",
						component: {
							type: ComponentType.TextInput,
							custom_id: "recommendation-title",
							style: TextInputStyle.Short,
							max_length: 100,
							required: true,
						},
					},
					{
						type: ComponentType.Label,
						label: "Description",
						component: {
							type: ComponentType.TextInput,
							custom_id: "recommendation-description",
							style: TextInputStyle.Paragraph,
							required: true,
						},
					},
				],
			},
		});
	});

	it("asks for configuration when no channel is set", async () => {
		const response = await sendInteraction(commandInteraction("recommendation"));

		expect(await response.json()).toEqual(
			ephemeral("No recommendation channel was set. Ask Server Administrator to set one"),
		);
	});

	it("refuses to run outside a server", async () => {
		const response = await sendInteraction(commandInteraction("recommendation", {}));

		expect(await response.json()).toEqual(ephemeral(constants.Responses.RUN_IN_SERVER));
	});

	it("reports a database failure", async () => {
		const consoleError = vi.spyOn(console, "error").mockReturnValue();
		await env.DATABASE.exec("DROP TABLE guild_config");

		const response = await sendInteraction(commandInteraction("recommendation"));

		expect(await response.json()).toEqual(ephemeral("There was an error querying database"));
		expect(consoleError).toHaveBeenCalledWith(NO_SUCH_TABLE);
	});
});

describe("recommendation modal", () => {
	it("posts the recommendation to the configured channel", async () => {
		await setRecommendationChannel(env.DATABASE, TEXT_CHANNEL);
		const fetchMock = mockDiscordResponse({ id: "4" });

		const response = await submitRecommendation();

		expect(await response.json()).toEqual(ephemeral("Successfully sent recommendation!"));
		expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
			RouteBases.api + Routes.channelMessages(CHANNEL_ID),
			expect.objectContaining({
				method: "POST",
				headers: { Authorization: "Bot test-bot-token", "content-type": "application/json" },
			}),
		);
		expect(JSON.parse(lastRequestBody())).toEqual({
			embeds: [
				{
					author: {
						name: `Detective (${USER.id})`,
						icon_url: RouteBases.cdn + CDNRoutes.userAvatar(USER.id, USER.avatar, ImageFormat.PNG),
					},
					title: "Fallout 4",
					description: "Another settlement needs your help",
					footer: { text: `${constants.App.NAME} ${constants.App.VERSION}` },
					color: constants.Colors.MINUTEMEN_ORANGE,
					timestamp: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T.+Z$/),
				},
			],
			allowed_mentions: { parse: [] },
		});
	});

	it("creates a post in a forum channel", async () => {
		await setRecommendationChannel(env.DATABASE, {
			...TEXT_CHANNEL,
			recommendationChannelType: ChannelType.GuildForum,
		});
		const fetchMock = mockDiscordResponse({ id: "4" });

		const response = await submitRecommendation();

		expect(await response.json()).toEqual(ephemeral("Successfully sent recommendation!"));
		expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
			RouteBases.api + Routes.threads(CHANNEL_ID),
			expect.objectContaining({ method: "POST" }),
		);
		expect(JSON.parse(lastRequestBody())).toEqual({
			name: "Fallout 4",
			message: {
				embeds: [expect.objectContaining({ title: "Fallout 4", description: "Another settlement needs your help" })],
				allowed_mentions: { parse: [] },
			},
		});
	});

	it("posts to a channel saved before channel types were stored", async () => {
		await env.DATABASE.prepare("INSERT INTO guild_config (guild_id, recommendation_channel_id) VALUES (?, ?)")
			.bind(GUILD_ID, CHANNEL_ID)
			.run();
		const fetchMock = mockDiscordResponse({ id: "4" });

		await submitRecommendation();

		expect(fetchMock).toHaveBeenCalledExactlyOnceWith(
			RouteBases.api + Routes.channelMessages(CHANNEL_ID),
			expect.anything(),
		);
	});

	it.each([
		{ source: "global name", member: { ...MEMBER, nick: null }, name: "Nick Valentine" },
		{
			source: "username",
			member: { ...MEMBER, nick: null, user: { ...USER, global_name: null } },
			name: "nick.valentine",
		},
	])("falls back to the author's $source", async ({ member, name }) => {
		await setRecommendationChannel(env.DATABASE, TEXT_CHANNEL);
		mockDiscordResponse({ id: "4" });

		await submitRecommendation({ guild_id: GUILD_ID, member });

		expect(JSON.parse(lastRequestBody())).toMatchObject({ embeds: [{ author: { name: `${name} (${USER.id})` } }] });
	});

	it("reports an error from Discord", async () => {
		const consoleError = vi.spyOn(console, "error").mockReturnValue();
		await setRecommendationChannel(env.DATABASE, TEXT_CHANNEL);
		mockDiscordResponse({ message: "Missing Access" }, { status: 403 });

		const response = await submitRecommendation();

		expect(await response.json()).toEqual(
			ephemeral("There was an error sending recommendation to a channel. Contact bot developer"),
		);
		expect(consoleError).toHaveBeenCalledWith(
			expect.objectContaining({ message: expect.stringContaining("Missing Access") }),
		);
	});

	it("doesn't post when no channel is set", async () => {
		const response = await submitRecommendation();

		expect(await response.json()).toEqual(ephemeral("Recommendation channel was not set"));
		expect(fetch).not.toHaveBeenCalled();
	});

	it("refuses to run outside a server", async () => {
		const response = await submitRecommendation({ user: USER });

		expect(await response.json()).toEqual(ephemeral(constants.Responses.RUN_IN_SERVER));
		expect(fetch).not.toHaveBeenCalled();
	});

	it("reports a database failure", async () => {
		const consoleError = vi.spyOn(console, "error").mockReturnValue();
		await env.DATABASE.exec("DROP TABLE guild_config");

		const response = await submitRecommendation();

		expect(await response.json()).toEqual(
			ephemeral("There was an error getting a recommendation channel from the database"),
		);
		expect(consoleError).toHaveBeenCalledWith(NO_SUCH_TABLE);
		expect(fetch).not.toHaveBeenCalled();
	});
});

function lastRequestBody(): string {
	const body = vi.mocked(fetch).mock.lastCall?.[1]?.body;
	if (typeof body !== "string") throw new TypeError("No JSON message was sent to Discord");
	return body;
}
