import { ChannelType, SelectMenuDefaultValueType } from "discord-api-types/v10";
import { makeActionRow, makeChannelSelect, makeContainer, makeTextDisplay } from "discord-hono";

import factory from "#app/init.ts";

import { setRecommendationChannel } from "./database.ts";

export interface ConfigPanelData {
	readonly recommendationChannelId: string | undefined;
}

const recommendationChannelSelect = makeChannelSelect("recommendation-channel").channel_types([
	ChannelType.GuildText,
	ChannelType.GuildForum,
]);

export function renderConfigPanel(configData: ConfigPanelData) {
	return makeContainer([
		makeTextDisplay(
			["# Seconds Boy Configuration", "### Recommendation Channel", "Where to post recommendations"].join("\n"),
		),
		makeActionRow([
			recommendationChannelSelect
				.clone()
				.default_values(
					configData.recommendationChannelId
						? [{ id: configData.recommendationChannelId, type: SelectMenuDefaultValueType.Channel }]
						: [],
				),
		]),
	]);
}

const configPanelComponents = [
	factory.component(recommendationChannelSelect, async (c) => {
		const { guild_id, data } = c.interaction;
		if (!guild_id) return c.flags("EPHEMERAL").res("Choose a channel in a server");

		const [recommendationChannelId] = data.values;
		const { type: recommendationChannelType } = data.resolved.channels[recommendationChannelId];

		try {
			await setRecommendationChannel(c.env.DATABASE, {
				guildId: guild_id,
				recommendationChannelId,
				recommendationChannelType,
			});
		} catch (error) {
			console.error(error);
			return c.flags("EPHEMERAL").res("There was an error saving configuration to the database");
		}

		return c
			.flags("EPHEMERAL", "IS_COMPONENTS_V2")
			.update()
			.res({ components: [renderConfigPanel({ recommendationChannelId })] });
	}),
] as const;

export default configPanelComponents;
