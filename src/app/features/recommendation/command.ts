import { makeSlashCommand } from "discord-hono";

import factory from "#app/init.ts";

import modal from "./modal.ts";

export default factory.command(makeSlashCommand("recommendation", "Write a recommendation"), (c) =>
	c.resModal(modal.modal.clone()),
);
