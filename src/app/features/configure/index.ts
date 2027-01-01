import command from "./command.ts";
import configPanelComponents from "./configPanel.ts";

const configure = [command, ...configPanelComponents] as const;

export default configure;
