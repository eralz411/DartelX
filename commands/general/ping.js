const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency")
    .setDescriptionLocalizations({
      ar: "فحص سرعة استجابة البوت"
    }),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    const start = Date.now();

    const payload = {
      content: t("جارٍ الفحص...", "Measuring latency...")
    };

    let message;

    if (ctx.type === "slash") {
      await ctx.interaction.deferReply();
    } else {
      message = await ctx.message.reply(payload);
    }

    const response = Date.now() - start;
    const ping = ctx.client.ws.ping;

    const status = ping < 0
      ? t("⚪ غير متاح", "⚪ Unavailable")
      : ping < 100
        ? t("🟢 اتصال ممتاز", "🟢 Excellent Connection")
        : ping < 200
          ? t("🟡 اتصال جيد", "🟡 Good Connection")
          : t("🔴 اتصال بطيء", "🔴 Slow Connection");

    const embed = new EmbedBuilder()
      .setColor("#A46A4E")
      .setTitle(`${ctx.client.user.username} — Latency`)
      .addFields(
        {
          name: "Gateway",
          value: `\`${ping < 0 ? "N/A" : ping + " ms"}\``,
          inline: true
        },
        {
          name: "Response",
          value: `\`${response} ms\``,
          inline: true
        },
        {
          name: t("الحالة", "Status"),
          value: status
        }
      )
      .setFooter({
        text: `${ctx.client.user.username} • System Status`,
        iconURL: ctx.client.user.displayAvatarURL()
      })
      .setTimestamp();

    const result = {
      content: null,
      embeds: [embed]
    };

    if (ctx.type === "slash")
      return ctx.interaction.editReply(result);

    return message.edit(result);
  }
};