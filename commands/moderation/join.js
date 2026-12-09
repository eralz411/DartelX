const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const {
  joinVoiceChannel,
  entersState,
  VoiceConnectionStatus
} = require("@discordjs/voice");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("join")
    .setDescription("Join your voice channel")
    .setDescriptionLocalizations({
      ar: "الانضمام إلى القناة الصوتية"
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.Administrator
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    if (!ctx.member.permissions.has(
      PermissionFlagsBits.Administrator
    )) {
      return ctx.reply(t(
        "❌ هذا الأمر مخصص للمسؤولين فقط.",
        "❌ Administrator permission is required."
      ));
    }

    const channel = ctx.member.voice?.channel;

    if (!channel) {
      return ctx.reply(t(
        "❌ انضم إلى قناة صوتية أولًا.",
        "❌ Join a voice channel first."
      ));
    }

    if (!channel.joinable) {
      return ctx.reply(t(
        "❌ لا يمكنني الانضمام إلى هذه القناة.",
        "❌ I cannot join this channel."
      ));
    }

    if (ctx.type === "slash") {
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });
    }

    let connection;

    try {
      connection = joinVoiceChannel({
        channelId: channel.id,
        guildId: ctx.guild.id,
        adapterCreator: ctx.guild.voiceAdapterCreator,
        selfDeaf: true,
        selfMute: true
      });

      connection.on("error", console.error);

      await entersState(
        connection,
        VoiceConnectionStatus.Ready,
        30000
      );

      return ctx.reply(t(
        `✅ تم الانضمام إلى ${channel.name}.`,
        `✅ Joined ${channel.name}.`
      ));

    } catch (error) {
      console.error(error);

      if (connection &&
          connection.state.status !== VoiceConnectionStatus.Destroyed) {
        connection.destroy();
      }

      return ctx.reply(t(
        "❌ تعذر الاتصال بالقناة الصوتية.",
        "❌ Failed to connect to voice channel."
      ));
    }
  }
};