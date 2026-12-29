import { TextInputStyle } from "discord-api-types/v10";
import { makeLabel, makeModal, makeTextInput } from "discord-hono";

import factory from "#app/init.ts";

export default factory.modal(
	makeModal("recommendation", "Write a Recommendation", [
		makeLabel("Title", makeTextInput("recommendation-title", undefined, TextInputStyle.Short).required(true)),
		makeLabel(
			"Description",
			makeTextInput("recommendation-description", undefined, TextInputStyle.Paragraph).required(true),
		),
	]),

	(c) => c.flags("EPHEMERAL").res("Not implemented"),
);
