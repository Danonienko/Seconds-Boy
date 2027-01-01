import { InteractionResponseType } from "discord-api-types/v10";
import { describe, expect, it } from "vitest";

import { commandInteraction, sendInteraction } from "../../helpers/interactions.ts";

describe("/ping", () => {
	it("replies with Pong!", async () => {
		const response = await sendInteraction(commandInteraction("ping"));

		expect(await response.json()).toEqual({
			type: InteractionResponseType.ChannelMessageWithSource,
			data: { content: "Pong! 🏓" },
		});
	});
});
