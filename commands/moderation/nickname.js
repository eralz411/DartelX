const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("nickname")
    .setDescription("Change member nickname")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageNicknames
    )
    .addUserOption(o => o
      .setName("user")
      .setDescription("Member")
      .setRequired(true)
    )
    .addStringOption(o => o
      .setName("name")
      .setDescription("New nickname or reset")
      .setMaxLength(32)
      .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;
    const permission = PermissionFlagsBits.ManageNicknames;

    if (!ctx.member.permissions.has(permission))
      return ctx.reply(t(icon(E.Cross, "لا تملك الصلاحية."), icon(E.Cross, "Missing permission.")));

    if (!ctx.guild.members.me.permissions.has(permission))
      return ctx.reply(t(icon(E.Cross, "لا أملك الصلاحية."), icon(E.Cross, "Bot lacks permission.")));

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    const name = (
      ctx.type === "slash"
        ? ctx.interaction.options.getString("name")
        : ctx.args.slice(1).join(" ")
    )?.trim();

    if (!id || !/^\d{17,20}$/.test(id) || !name || name.length > 32)
      return ctx.reply(t(icon(E.Cross, "بيانات غير صالحة."), icon(E.Cross, "Invalid input.")));

    if (ctx.type === "slash")
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

    const target = await ctx.guild.members.fetch(id)
      .catch(() => null);

    if (!target)
      return ctx.reply(t(icon(E.Cross, "العضو غير موجود."), icon(E.Cross, "Member not found.")));

    if (
      !target.manageable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    )
      return ctx.reply(t(icon(E.Cross, "لا يمكنك تعديل هذا العضو."), icon(E.Cross, "Cannot manage this member.")));

    await target.setNickname(
      name.toLowerCase() === "reset" ? null : name
    );

    return ctx.reply(t(
      icon(E.Check, "تم تحديث لقب العضو."),
      icon(E.Check, "Nickname updated.")
    ));
  }
};