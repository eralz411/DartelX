const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const {
  getVoiceConnection
} = require("@discordjs/voice");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("leave")
    .setDescription("Leave the voice channel")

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

    const connection = getVoiceConnection(
      ctx.guild.id
    );

    if (!connection) {
      return ctx.reply(t(
        icon(E.Cross, "البوت غير متصل بقناة صوتية."),
        icon(E.Cross, "The bot is not connected to voice.")
      ));
    }

    connection.destroy();

    return ctx.reply(t(
      icon(E.Check, "تمت مغادرة القناة الصوتية."),
      icon(E.Check, "Left the voice channel.")
    ));
  }
};