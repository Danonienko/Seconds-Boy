-- Migration number: 0002 	 2026-12-31T11:49:26.758Z
ALTER TABLE guild_config
ADD COLUMN recommendation_channel_type INTEGER;
