import ping from "#app/features/ping.ts";

import configure from "./configure/index.ts";
import recommendation from "./recommendation/index.ts";

const features = [ping, ...recommendation, ...configure] as const;

export default features;
