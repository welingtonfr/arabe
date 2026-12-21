import type { ButtonInteraction, ChatInputCommandInteraction, Interaction } from "discord.js";
import { describe, expect, it, vi } from "vitest";
import { buttonId, createRouter, type SlashCommand } from "./router.js";

const command = (name: string, execute = vi.fn(async () => undefined)): SlashCommand => ({
  name,
  definition: { name, description: name },
  execute,
});

const chatInput = (commandName: string) =>
  ({ isChatInputCommand: () => true, isAutocomplete: () => false, isButton: () => false, commandName }) as unknown as ChatInputCommandInteraction;

const button = (customId: string) =>
  ({ isChatInputCommand: () => false, isAutocomplete: () => false, isButton: () => true, customId }) as unknown as ButtonInteraction;

describe("router", () => {
  it("expõe as definições de todos os comandos", () => {
    const router = createRouter([{ commands: [command("a")] }, { commands: [command("b")] }]);
    expect(router.commandDefinitions.map((d) => d.name)).toEqual(["a", "b"]);
  });

  it("recusa comando e rota duplicados", () => {
    expect(() => createRouter([{ commands: [command("a")] }, { commands: [command("a")] }])).toThrow("comando duplicado");
    const route = { route: "x:y", execute: vi.fn(async () => undefined) };
    expect(() => createRouter([{ buttons: [route] }, { buttons: [route] }])).toThrow("rota de botão duplicada");
  });

  it("despacha comando pelo nome", async () => {
    const execute = vi.fn(async () => undefined);
    const router = createRouter([{ commands: [command("saldo", execute)] }, { commands: [command("loja")] }]);
    await router.handle(chatInput("saldo") as Interaction);
    expect(execute).toHaveBeenCalledOnce();
  });

  it("despacha botão com os argumentos do customId", async () => {
    const execute = vi.fn(async () => undefined);
    const router = createRouter([{ buttons: [{ route: "album:page", execute }] }]);
    const interaction = button(buttonId("album:page", "123", 2));
    await router.handle(interaction as Interaction);
    expect(execute).toHaveBeenCalledWith(interaction, ["123", "2"]);
  });

  it("responde erro de domínio sem derrubar o handler", async () => {
    const reply = vi.fn(async () => undefined);
    const failing = command("x", vi.fn(async () => Promise.reject(new Error("boom"))));
    const router = createRouter([{ commands: [failing] }]);
    const interaction = { ...chatInput("x"), isRepliable: () => true, deferred: false, replied: false, reply };
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    await expect(router.handle(interaction as unknown as Interaction)).resolves.toBeUndefined();
    expect(reply).toHaveBeenCalledOnce();
  });
});
