const { COLOR, E, icon } = require("../../utils/ui");

const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency")
    ,

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    const start = Date.now();
    let message;

    if (ctx.type === "slash") {
      await ctx.interaction.deferReply();
    } else {
      message = await ctx.message.reply({
        content: `${E.Clock} ${t(
          "جارٍ الفحص...",
          "Measuring latency..."
        )}`
      });
    }

    const response = Date.now() - start;
    const ping = ctx.client.ws.ping;
    const gateway = ping < 0 ? "N/A" : `${ping} ms`;

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(`${E.Ping} ${t(
        "حالة الاتصال",
        "Connection Status"
      )}`)
      .setDescription([
        `**${t("البوابة", "Gateway")}:** \`${gateway}\``,
        `**${t("الاستجابة", "Response")}:** \`${response} ms\``
      ].join("\n"))
      .setFooter({
        text: ctx.user.username,
        iconURL: ctx.user.displayAvatarURL()
      })
      .setTimestamp();

    const result = {
      content: null,
      embeds: [embed]
    };

    if (ctx.type === "slash") {
      return ctx.interaction.editReply(result);
    }

    return message.edit(result);
  }
};
