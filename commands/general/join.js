const { SlashCommandBuilder } = require("discord.js");

const {
  joinVoiceChannel,
  entersState,
  VoiceConnectionStatus
} = require("@discordjs/voice");

const { t } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("join")
    .setDescription("Join your voice channel")
    .setDescriptionLocalizations({
      ar: "دخول الروم الصوتي"
    }),

  async execute(ctx) {
    const channel = ctx.member?.voice?.channel;

    if (!channel) {
      return ctx.reply(t(ctx, "voice_required"));
    }

    if (!channel.joinable) {
      return ctx.reply(t(ctx, "voice_permission"));
    }

    if (ctx.type === "slash") {
      await ctx.interaction.deferReply();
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

      return ctx.reply(
        `${t(ctx, "voice_joined")} ${channel.name}`
      );

    } catch (error) {
      console.error(error);

      if (
        connection &&
        connection.state.status !==
          VoiceConnectionStatus.Destroyed
      ) {
        connection.destroy();
      }

      return ctx.reply(t(ctx, "voice_failed"));
    }
  }
};