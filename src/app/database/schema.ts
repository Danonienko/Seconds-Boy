import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const guildConfig = sqliteTable("guild_config", {
	guildId: text("guild_id").primaryKey(),
	recommendationChannelId: text("recommendation_channel_id"),
	recommendationChannelType: integer("recommendation_channel_type"),
});
