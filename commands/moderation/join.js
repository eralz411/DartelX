const { COLOR, E, icon } = require("../../utils/ui");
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
        icon(E.Cross, "هذا الأمر مخصص للمسؤولين فقط."),
        icon(E.Cross, "Administrator permission is required.")
      ));
    }

    const channel = ctx.member.voice?.channel;

    if (!channel) {
      return ctx.reply(t(
        icon(E.Cross, "انضم إلى قناة صوتية أولًا."),
        icon(E.Cross, "Join a voice channel first.")
      ));
    }

    if (!channel.joinable) {
      return ctx.reply(t(
        icon(E.Cross, "لا يمكنني الانضمام إلى هذه القناة."),
        icon(E.Cross, "I cannot join this channel.")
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
        icon(E.Check, `تم الانضمام إلى ${channel.name}.`),
        icon(E.Check, `Joined ${channel.name}.`)
      ));

    } catch (error) {
      console.error(error);

      if (connection &&
          connection.state.status !== VoiceConnectionStatus.Destroyed) {
        connection.destroy();
      }

      return ctx.reply(t(
        icon(E.Cross, "تعذر الاتصال بالقناة الصوتية."),
        icon(E.Cross, "Failed to connect to voice channel.")
      ));
    }
  }
};