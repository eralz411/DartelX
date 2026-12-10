const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("slowmode")
    .setDescription("Set channel slowmode")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageChannels
    )
    .addIntegerOption(o => o
      .setName("seconds")
      .setDescription("Seconds (0 disables)")
      .setMinValue(0)
      .setMaxValue(21600)
      .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;
    const permission = PermissionFlagsBits.ManageChannels;

    if (!ctx.channel.permissionsFor(ctx.member)?.has(permission))
      return ctx.reply(t(icon(E.Cross, "لا تملك الصلاحية."), icon(E.Cross, "Missing permission.")));

    if (!ctx.channel.permissionsFor(ctx.guild.members.me)?.has(permission))
      return ctx.reply(t(icon(E.Cross, "لا أملك الصلاحية."), icon(E.Cross, "Bot lacks permission.")));

    const seconds = ctx.type === "slash"
      ? ctx.interaction.options.getInteger("seconds")
      : Number(ctx.args[0]);

    if (!Number.isInteger(seconds) || seconds < 0 || seconds > 21600)
      return ctx.reply(t(icon(E.Cross, "مدة غير صالحة."), icon(E.Cross, "Invalid duration.")));

    if (typeof ctx.channel.setRateLimitPerUser !== "function")
      return ctx.reply(t(icon(E.Cross, "قناة غير مدعومة."), icon(E.Cross, "Unsupported channel.")));

    await ctx.channel.setRateLimitPerUser(seconds);

    return ctx.reply(seconds === 0
      ? t(icon(E.Check, "تم إلغاء الوضع البطيء."), icon(E.Check, "Slowmode disabled."))
      : t(
          icon(E.Check, `الوضع البطيء: ${seconds} ثانية.`),
          icon(E.Check, `Slowmode: ${seconds} seconds.`)
        )
    );
  }
};