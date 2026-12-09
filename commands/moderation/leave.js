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
    .setDescriptionLocalizations({
      ar: "مغادرة القناة الصوتية"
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

    const connection = getVoiceConnection(
      ctx.guild.id
    );

    if (!connection) {
      return ctx.reply(t(
        "❌ البوت غير متصل بقناة صوتية.",
        "❌ The bot is not connected to voice."
      ));
    }

    connection.destroy();

    return ctx.reply(t(
      "✅ تمت مغادرة القناة الصوتية.",
      "✅ Left the voice channel."
    ));
  }
};