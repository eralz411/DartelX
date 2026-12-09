
const {
  Client,
  GatewayIntentBits,
  Collection,
  Events,
  MessageFlags
} = require("discord.js");

const fs = require("node:fs");
const path = require("node:path");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates,
    GatewayIntentBits.GuildModeration
  ],
  allowedMentions: {
    parse: [],
    repliedUser: false
  }
});

client.commands = new Collection();

function loadCommands(directory) {
  if (!fs.existsSync(directory)) return;

  for (const file of fs.readdirSync(directory, {
    withFileTypes: true
  })) {
    const location = path.join(directory, file.name);

    if (file.isDirectory()) {
      loadCommands(location);
      continue;
    }

    if (!file.name.endsWith(".js")) continue;

    const command = require(location);

    if (!command.data || !command.execute) {
      console.warn(`Invalid command: ${location}`);
      continue;
    }

    client.commands.set(command.data.name, command);
    console.log(`Loaded: ${command.data.name}`);
  }
}

loadCommands(path.join(__dirname, "commands"));

client.once(Events.ClientReady, async bot => {
  console.log(`Online: ${bot.user.tag}`);

  try {
    await bot.application.commands.set(
      client.commands.map(command => command.data.toJSON())
    );

    console.log(
      `Registered ${client.commands.size} slash commands`
    );
  } catch (error) {
    console.error("Registration error:", error);
  }
});

client.on(Events.MessageCreate, async message => {
  if (
    message.author.bot ||
    !message.guild ||
    !message.content.startsWith("!")
  ) return;

  const args = message.content
    .slice(1)
    .trim()
    .split(/\s+/);

  const name = args.shift()?.toLowerCase();
  const command = client.commands.get(name);

  if (!command) return;

  try {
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
      "❌ Unable to execute this command."
    ).catch(console.error);
  }
});

client.on(Events.InteractionCreate, async interaction => {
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

          if (interaction.deferred) {
            return interaction.editReply(data);
          }

          if (interaction.replied) {
            return interaction.followUp(data);
          }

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
      interaction.isStringSelectMenu() ||
      interaction.isModalSubmit()
    ) {
      const name = interaction.customId.split(":")[0];
      const command = client.commands.get(name);

      if (command?.component) {
        await command.component(interaction, client);
      }
    }

  } catch (error) {
    console.error(error);

    const payload = {
      content: "❌ Unable to complete this action.",
      flags: MessageFlags.Ephemeral
    };

    if (interaction.deferred) {
      await interaction.editReply({
        content: payload.content
      }).catch(console.error);
    } else if (interaction.replied) {
      await interaction.followUp(payload)
        .catch(console.error);
    } else {
      await interaction.reply(payload)
        .catch(console.error);
    }
  }
});

client.on(Events.Error, console.error);

client.login(process.env.DISCORD_TOKEN);
