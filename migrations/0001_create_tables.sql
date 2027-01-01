-- Migration number: 0001 	 2026-12-29T23:16:35.472Z
CREATE TABLE guild_config (
	guild_id TEXT PRIMARY KEY,
	recommendation_channel_id TEXT
) STRICT;
