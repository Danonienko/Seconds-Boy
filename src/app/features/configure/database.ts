import type { ChannelType } from "discord-api-types/v10";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/d1";

import { guildConfig } from "#app/database/schema.ts";

type SetRecommendationChannelProps = {
	readonly guildId: string;
	readonly recommendationChannelId: string;
	readonly recommendationChannelType: ChannelType;
};

export async function getRecommendationChannel(db: D1Database, guildId: string) {
	const config = await drizzle(db)
		.select({ channelId: guildConfig.recommendationChannelId, channelType: guildConfig.recommendationChannelType })
		.from(guildConfig)
		.where(eq(guildConfig.guildId, guildId))
		.get();

	return {
		channelId: config?.channelId,
		channelType: config?.channelType,
	};
}

export async function setRecommendationChannel(
	db: D1Database,
	{ guildId, recommendationChannelId, recommendationChannelType }: SetRecommendationChannelProps,
) {
	return drizzle(db)
		.insert(guildConfig)
		.values({ guildId, recommendationChannelId, recommendationChannelType })
		.onConflictDoUpdate({ target: guildConfig.guildId, set: { recommendationChannelId, recommendationChannelType } });
}
