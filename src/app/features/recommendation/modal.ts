import { ChannelType, TextInputStyle } from "discord-api-types/v10";
import { makeEmbed, makeEmbedAuthor, makeEmbedFooter, makeLabel, makeModal, makeTextInput } from "discord-hono";

import factory from "#app/init.ts";
import constants from "#app/lib/constants.ts";
import getAvatarUrl from "#app/lib/getAvatarUrl.ts";

import { getRecommendationChannel } from "../configure/database.ts";

const modal = factory.modal(
	makeModal("recommendation", "Write a Recommendation", [
		makeLabel(
			"Title",
			makeTextInput("recommendation-title", undefined, TextInputStyle.Short).required(true).max_length(100),
		),
		makeLabel(
			"Description",
			makeTextInput("recommendation-description", undefined, TextInputStyle.Paragraph).required(true),
		),
	]),

	async (c) => {
		const { guild_id, member } = c.interaction;
		if (!guild_id || !member) return c.flags("EPHEMERAL").res(constants.Responses.RUN_IN_SERVER);

		let channel;
		try {
			channel = await getRecommendationChannel(c.env.DATABASE, guild_id);
		} catch (error) {
			console.error(error);
			return c.flags("EPHEMERAL").res("There was an error getting a recommendation channel from the database");
		}
		if (!channel.channelId) return c.flags("EPHEMERAL").res("Recommendation channel was not set");

		const embed = makeEmbed()
			.author(
				makeEmbedAuthor(
					`${member.nick ?? member.user.global_name ?? member.user.username} (${member.user.id})`,
				).icon_url(getAvatarUrl(guild_id, member)),
			)
			.title(c.var["recommendation-title"])
			.description(c.var["recommendation-description"])
			.footer(makeEmbedFooter(`${constants.App.NAME} ${constants.App.VERSION}`))
			.color(constants.Colors.MINUTEMEN_ORANGE)
			.timestamp(new Date().toISOString());

		const message = {
			embeds: [embed],
			allowed_mentions: { parse: [] },
		};

		const response =
			channel.channelType === ChannelType.GuildForum
				? await c.rest("POST", "/channels/{channel.id}/threads", [channel.channelId], {
						name: c.var["recommendation-title"],
						message,
					})
				: await c.rest("POST", "/channels/{channel.id}/messages", [channel.channelId], message);
		const body = await response.text();

		if (response.ok) {
			return c.flags("EPHEMERAL").res("Successfully sent recommendation!");
		}

		console.error(new Error(body));
		return c.flags("EPHEMERAL").res("There was an error sending recommendation to a channel. Contact bot developer");
	},
);

export default modal;
