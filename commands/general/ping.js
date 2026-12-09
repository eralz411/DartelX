const { SlashCommandBuilder } = require("discord.js");
const { t } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("ping")
    .setDescription("Check bot latency")
    .setDescriptionLocalizations({
      ar: "عرض سرعة استجابة البوت"
    }),

  async execute(ctx) {
    await ctx.reply(
      `🏓 ${t(ctx, "ping")}: ${ctx.client.ws.ping}ms`
    );
  }
};