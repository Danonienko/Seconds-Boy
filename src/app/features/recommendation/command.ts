import { makeSlashCommand } from "discord-hono";

import factory from "#app/init.ts";
import constants from "#app/lib/constants.ts";

import { getRecommendationChannel } from "../configure/database.ts";
import modal from "./modal.ts";

const command = factory.command(makeSlashCommand("recommendation", "Write a recommendation"), async (c) => {
	const guildId = c.interaction.guild_id;
	if (!guildId) return c.flags("EPHEMERAL").res(constants.Responses.RUN_IN_SERVER);

	let channel;
	try {
		channel = await getRecommendationChannel(c.env.DATABASE, guildId);
	} catch (error) {
		console.error(error);
		return c.flags("EPHEMERAL").res("There was an error querying database");
	}
	if (!channel.channelId)
		return c.flags("EPHEMERAL").res("No recommendation channel was set. Ask Server Administrator to set one");

	return c.resModal(modal.modal.clone());
});

export default command;
