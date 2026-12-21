import type {
  AutocompleteInteraction,
  ButtonInteraction,
  ChatInputCommandInteraction,
  Interaction,
  RESTPostAPIChatInputApplicationCommandsJSONBody,
} from "discord.js";
import { errorMessage } from "./messages.js";

export interface SlashCommand {
  name: string;
  definition: RESTPostAPIChatInputApplicationCommandsJSONBody;
  execute(interaction: ChatInputCommandInteraction): Promise<void>;
  autocomplete?(interaction: AutocompleteInteraction): Promise<void>;
}

export interface ButtonRoute {
  route: string;
  execute(interaction: ButtonInteraction, args: string[]): Promise<void>;
}

export interface Feature {
  commands?: SlashCommand[];
  buttons?: ButtonRoute[];
}

export const buttonId = (route: string, ...args: (string | number)[]): string => [route, ...args].join(":");

const matchesRoute = (customId: string, route: string): boolean => customId.startsWith(`${route}:`);

const argsOf = (customId: string, route: string): string[] => customId.slice(route.length + 1).split(":");

function indexCommands(features: readonly Feature[]): Map<string, SlashCommand> {
  const index = new Map<string, SlashCommand>();
  for (const command of features.flatMap((f) => f.commands ?? [])) {
    if (index.has(command.name)) throw new Error(`comando duplicado: ${command.name}`);
    index.set(command.name, command);
  }
  return index;
}

function listButtons(features: readonly Feature[]): ButtonRoute[] {
  const routes = features.flatMap((f) => f.buttons ?? []);
  const seen = new Set<string>();
  for (const { route } of routes) {
    if (seen.has(route)) throw new Error(`rota de botão duplicada: ${route}`);
    seen.add(route);
  }
  return routes;
}

async function replyWithError(interaction: Interaction, error: unknown): Promise<void> {
  if (!interaction.isRepliable()) return;
  const content = errorMessage(error);
  const send = interaction.deferred || interaction.replied ? interaction.followUp.bind(interaction) : interaction.reply.bind(interaction);
  await send({ content, ephemeral: true }).catch(() => undefined);
}

export function createRouter(features: readonly Feature[]) {
  const commands = indexCommands(features);
  const buttons = listButtons(features);

  const dispatch = async (interaction: Interaction): Promise<void> => {
    if (interaction.isChatInputCommand()) {
      await commands.get(interaction.commandName)?.execute(interaction);
    } else if (interaction.isAutocomplete()) {
      await commands.get(interaction.commandName)?.autocomplete?.(interaction);
    } else if (interaction.isButton()) {
      const button = buttons.find((b) => matchesRoute(interaction.customId, b.route));
      await button?.execute(interaction, argsOf(interaction.customId, button.route));
    }
  };

  return {
    commandDefinitions: [...commands.values()].map((c) => c.definition),
    handle: async (interaction: Interaction): Promise<void> => {
      try {
        await dispatch(interaction);
      } catch (error) {
        await replyWithError(interaction, error);
      }
    },
  };
}
