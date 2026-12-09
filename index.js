const { Client, GatewayIntentBits } = require("discord.js");

const {
  joinVoiceChannel,
  getVoiceConnection,
  entersState,
  VoiceConnectionStatus
} = require("@discordjs/voice");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildVoiceStates
  ]
});

client.once("clientReady", () => {
  console.log(`Online: ${client.user.tag}`);
});

client.on("messageCreate", async message => {
  if (message.author.bot || !message.guild) return;

  const command = message.content.trim().toLowerCase();

  if (command === "!ping") {
    return message.reply(`Pong! ${client.ws.ping}ms`);
  }

  if (command === "!join") {
    const channel = message.member?.voice.channel;

    if (!channel) {
      return message.reply("❌ ادخل روم صوتي أولًا.");
    }

    if (!channel.joinable) {
      return message.reply("❌ لا أملك صلاحية الدخول.");
    }

    let connection;

    try {
      connection = joinVoiceChannel({
        channelId: channel.id,
        guildId: message.guild.id,
        adapterCreator: message.guild.voiceAdapterCreator,
        selfDeaf: true,
        selfMute: true
      });

      connection.on("error", console.error);

      await entersState(
        connection,
        VoiceConnectionStatus.Ready,
        30000
      );

      return message.reply(`✅ تم الدخول إلى ${channel.name}`);

    } catch (error) {
      console.error(error);

      if (connection &&
          connection.state.status !== VoiceConnectionStatus.Destroyed) {
        connection.destroy();
      }

      return message.reply("❌ تعذر الاتصال بالروم الصوتي.");
    }
  }

  if (command === "!leave") {
    const connection = getVoiceConnection(message.guild.id);

    if (!connection) {
      return message.reply("❌ لست في روم صوتي.");
    }

    connection.destroy();
    return message.reply("✅ تمت مغادرة الروم الصوتي.");
  }
});

client.login(process.env.DISCORD_TOKEN);