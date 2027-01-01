import { PermissionFlagsBits } from "discord-api-types/v10";
import { makeSlashCommand } from "discord-hono";

import factory from "#app/init.ts";
import constants from "#app/lib/constants.ts";

import { renderConfigPanel } from "./configPanel.ts";
import { getRecommendationChannel } from "./database.ts";

const command = factory.command(
	makeSlashCommand("configure", "Modify bot's configuration").default_member_permissions(
		PermissionFlagsBits.ManageGuild.toString(),
	),

	async (c) => {
		const guildId = c.interaction.guild_id;
		if (!guildId) return c.flags("EPHEMERAL").res(constants.Responses.RUN_IN_SERVER);

		let channel;
		try {
			channel = await getRecommendationChannel(c.env.DATABASE, guildId);
		} catch (error) {
			console.error(error);
			return c.flags("EPHEMERAL").res("There was an error querying database for server config");
		}

		return c
			.flags("EPHEMERAL", "IS_COMPONENTS_V2")
			.res({ components: [renderConfigPanel({ recommendationChannelId: channel.channelId ?? undefined })] });
	},
);

export default command;
