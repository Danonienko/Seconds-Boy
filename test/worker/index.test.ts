import { exports } from "cloudflare:workers";
import { InteractionResponseType, InteractionType } from "discord-api-types/v10";
import { describe, expect, it } from "vitest";

import { commandInteraction, sendInteraction, sign } from "../helpers/interactions.ts";

const URL = "https://seconds-boy.test/";
const TIMESTAMP = "1700000000";
const PING_BODY = JSON.stringify({ type: InteractionType.Ping });

describe("interactions endpoint", () => {
	it("answers Discord's PING", async () => {
		const response = await sendInteraction({ type: InteractionType.Ping });

		expect(response.status).toBe(200);
		expect(await response.json()).toEqual({ type: InteractionResponseType.Pong });
	});

	it("rejects a request without signature headers", async () => {
		const response = await exports.default.fetch(URL, { method: "POST", body: PING_BODY });

		expect(response.status).toBe(401);
	});

	it.each([
		{ tampered: "body", body: JSON.stringify(commandInteraction("ping")), timestamp: TIMESTAMP },
		{ tampered: "timestamp", body: PING_BODY, timestamp: "1700000001" },
	])("rejects a signature that doesn't match the $tampered", async ({ body, timestamp }) => {
		const response = await exports.default.fetch(URL, {
			method: "POST",
			headers: {
				"x-signature-ed25519": await sign(PING_BODY, TIMESTAMP),
				"x-signature-timestamp": timestamp,
			},
			body,
		});

		expect(response.status).toBe(401);
	});
});
