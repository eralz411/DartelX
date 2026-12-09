const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("clear")
    .setDescription("Delete messages")
    .setDescriptionLocalizations({
      ar: "حذف الرسائل"
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageMessages
    )
    .addIntegerOption(o => o
      .setName("amount")
      .setDescription("Number of messages")
      .setMinValue(1)
      .setMaxValue(100)
      .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    const permission = PermissionFlagsBits.ManageMessages;

    if (!ctx.channel.permissionsFor(ctx.member)?.has(permission))
      return ctx.reply(t("❌ لا تملك الصلاحية.", "❌ Missing permission."));

    if (!ctx.channel.permissionsFor(ctx.guild.members.me)?.has(permission))
      return ctx.reply(t("❌ لا أملك الصلاحية.", "❌ Bot lacks permission."));

    const amount = ctx.type === "slash"
      ? ctx.interaction.options.getInteger("amount")
      : Number(ctx.args[0]);

    if (!Number.isInteger(amount) || amount < 1 || amount > 100)
      return ctx.reply(t("❌ أدخل عددًا من 1 إلى 100.", "❌ Enter a number from 1 to 100."));

    if (typeof ctx.channel.bulkDelete !== "function")
      return ctx.reply(t("❌ قناة غير مدعومة.", "❌ Unsupported channel."));

    if (ctx.type === "slash")
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

    const messages = await ctx.channel.messages.fetch({
      limit: amount,
      ...(ctx.type === "prefix"
        ? { before: ctx.message.id }
        : {})
    });

    const deleted = await ctx.channel.bulkDelete(messages, true);

    return ctx.reply(t(
      `✅ تم حذف ${deleted.size} رسالة.`,
      `✅ Deleted ${deleted.size} messages.`
    ));
  }
};