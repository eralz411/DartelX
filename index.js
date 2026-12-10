const { COLOR, E, icon } = require("./utils/ui");
const {
  Client,
  GatewayIntentBits,
  Collection,
  Events,
  MessageFlags,
  Partials
} = require("discord.js");

const fs = require("node:fs");
const path = require("node:path");

const tickets = require("./systems/tickets");
const welcome = require("./systems/welcome");
const goodbye = require("./systems/goodbye");
const logs = require("./systems/logs");
const voiceLeveling = require("./systems/voice-leveling");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration
  ],

  partials: [
    Partials.Message,
    Partials.Channel,
    Partials.GuildMember
  ],

  allowedMentions: {
    parse: [],
    repliedUser: false
  }
});

client.commands = new Collection();

function loadCommands(directory) {
  if (!fs.existsSync(directory)) return;

  for (const file of fs.readdirSync(
    directory, { withFileTypes: true }
  )) {
    const location = path.join(directory, file.name);

    if (file.isDirectory()) {
      loadCommands(location);
      continue;
    }

    if (!file.name.endsWith(".js")) continue;

    let command;

    try {
      command = require(location);
    } catch (error) {
      console.error(`Unable to load command: ${location}`, error);
      continue;
    }

    if (!command.data || !command.execute) {
      console.warn(`Invalid command: ${location}`);
      continue;
    }

    if (client.commands.has(command.data.name))
      throw new Error(
        `Duplicate command: ${command.data.name}`
      );

    client.commands.set(
      command.data.name,
      command
    );

    console.log(`Loaded: ${command.data.name}`);
  }
}

loadCommands(path.join(__dirname, "commands"));

client.once(Events.ClientReady, async bot => {
    console.log(`Online: ${bot.user.tag}`);

    voiceLeveling.start(bot);

  try {
    await bot.application.commands.set(
      client.commands.map(command =>
        command.data.toJSON()
      )
    );

    console.log(
      `Registered ${client.commands.size} slash commands`
    );

  } catch (error) {
    console.error("Registration error:", error);
  }
});

client.on(Events.MessageCreate, async message => {
  if (message.author.bot || !message.guild) return;

  try {
    for (const command of client.commands.values()) {
      if (typeof command.onMessage === "function")
        await command.onMessage(message)
          .catch(console.error);
    }

    if (!message.content.startsWith("!")) return;

    const args = message.content
      .slice(1).trim().split(/\s+/);

    const name = args.shift()?.toLowerCase();
    const command = client.commands.get(name);

    if (!command) return;

    await command.execute({
      client,
      type: "prefix",
      message,
      guild: message.guild,
      member: message.member,
      user: message.author,
      channel: message.channel,
      args,
      reply: payload => message.reply(payload)
    });

  } catch (error) {
    console.error(error);

    await message.reply(
      icon(E.Cross, "Unable to execute this command.")
    ).catch(console.error);
  }
});

client.on(
  Events.InteractionCreate,
  async interaction => {
    if (!interaction.inGuild()) return;

    try {
      if (interaction.isChatInputCommand()) {
        const command = client.commands.get(
          interaction.commandName
        );

        if (!command) return;

        await command.execute({
          client,
          type: "slash",
          interaction,
          guild: interaction.guild,
          member: interaction.member,
          user: interaction.user,
          channel: interaction.channel,
          args: [],

          reply: async payload => {
            const data = typeof payload === "string"
              ? { content: payload }
              : payload;

            if (interaction.replied)
              return interaction.followUp({
                ...data,
                ...(command.private
                  ? { flags: MessageFlags.Ephemeral }
                  : {})
              });

            if (interaction.deferred)
              return interaction.editReply(data);

            return interaction.reply({
              ...data,
              ...(command.private
                ? { flags: MessageFlags.Ephemeral }
                : {})
            });
          }
        });

        return;
      }

      if (
        interaction.isButton() ||
        interaction.isAnySelectMenu() ||
        interaction.isModalSubmit()
      ) {
        const name =
          interaction.customId.split(":")[0];

        if (name === "ticket") {
          await tickets.handle(interaction);
          return;
        }

        const command = client.commands.get(name);

        if (command?.component)
          await command.component(
            interaction, client
          );
      }

    } catch (error) {
      console.error(error);

      const payload = {
        content: icon(E.Cross, "Unable to complete this action."),
        flags: MessageFlags.Ephemeral
      };

      if (interaction.replied) {
        await interaction.followUp(payload)
          .catch(console.error);

      } else if (interaction.deferred) {
        await interaction.editReply({
          content: payload.content
        }).catch(console.error);

      } else {
        await interaction.reply(payload)
          .catch(console.error);
      }
    }
  }
);

client.on(Events.GuildMemberAdd, member => {
  welcome(member).catch(console.error);
});

client.on(Events.GuildMemberRemove, member => {
  goodbye(member).catch(console.error);
});

client.on(Events.VoiceStateUpdate, (oldState, newState) => {
  voiceLeveling.handle(oldState, newState).catch(console.error);
});

logs.register(client);

client.on(Events.Error, console.error);

process.on("unhandledRejection", error => {
  console.error("Unhandled promise rejection:", error);
});

process.on("uncaughtException", error => {
  console.error("Uncaught exception:", error);
});

if (!process.env.DISCORD_TOKEN) {
  console.error("DISCORD_TOKEN is not configured.");
  process.exitCode = 1;
} else {
  client.login(process.env.DISCORD_TOKEN)
    .catch(error => {
      console.error("Discord login failed:", error);
      process.exitCode = 1;
    });
}
