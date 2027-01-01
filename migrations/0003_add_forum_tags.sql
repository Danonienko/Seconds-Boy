-- database: ../.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/a96385b99ab9e20d2a38f1c517347eb1e2f881b5cef7b70b4bf41842eb7cc06b.sqlite
-- Migration number: 0003 	 2026-12-31T14:08:13.690Z
ALTER TABLE guild_config
ADD COLUMN forum_tag TEXT;
