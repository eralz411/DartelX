const { SlashCommandBuilder } = require("discord.js");
const { getVoiceConnection } = require("@discordjs/voice");
const { t } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Leave the voice channel")
    .setDescriptionLocalizations({
      ar: "مغادرة الروم الصوتي"
    }),

  async execute(ctx) {
    const connection = getVoiceConnection(ctx.guild.id);

    if (!connection) {
      return ctx.reply(t(ctx, "voice_not_connected"));
    }

    connection.destroy();

    return ctx.reply(t(ctx, "voice_left"));
  }
};