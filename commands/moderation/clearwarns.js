const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");
const { clearWarnings } = require("../../utils/warnings");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("clearwarns")
    .setDescription("Clear member warnings")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.ModerateMembers
    )
    .addUserOption(o => o
      .setName("user")
      .setDescription("Member")
      .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    if (!ctx.member.permissions.has(
      PermissionFlagsBits.ModerateMembers
    ))
      return ctx.reply(t(icon(E.Cross, "لا تملك الصلاحية."), icon(E.Cross, "Missing permission.")));

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    if (!id || !/^\d{17,20}$/.test(id))
      return ctx.reply(t(icon(E.Cross, "حدد عضوًا."), icon(E.Cross, "Specify a member.")));

    if (ctx.type === "slash")
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

    const target = await ctx.guild.members.fetch(id)
      .catch(() => null);

    if (!target)
      return ctx.reply(t(icon(E.Cross, "العضو غير موجود."), icon(E.Cross, "Member not found.")));

    if (
      target.id === ctx.guild.ownerId ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    )
      return ctx.reply(t(icon(E.Cross, "لا يمكنك تعديل هذا العضو."), icon(E.Cross, "Cannot moderate this member.")));

    const count = clearWarnings(ctx.guild.id, id);

    return ctx.reply(t(
      icon(E.Check, `تم حذف ${count} تحذير.`),
      icon(E.Check, `Cleared ${count} warnings.`)
    ));
  }
};