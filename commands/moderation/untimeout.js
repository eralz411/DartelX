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
    .setName("untimeout")
    .setDescription("Remove a member's timeout")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.ModerateMembers
    )
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Member to untimeout")
        .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const msg = (arabic, english) =>
      ar ? arabic : english;

    if (!ctx.member.permissions.has(
      PermissionFlagsBits.ModerateMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا تملك الصلاحية المطلوبة."),
        icon(E.Cross, "You lack the required permission.")
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.ModerateMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا أملك الصلاحية المطلوبة."),
        icon(E.Cross, "I lack the required permission.")
      ));
    }

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    if (!id || !/^\d{17,20}$/.test(id)) {
      return ctx.reply(msg(
        icon(E.Cross, "يرجى تحديد عضو."),
        icon(E.Cross, "Please specify a member.")
      ));
    }

    if (ctx.type === "slash") {
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });
    }

    const target = await ctx.guild.members
      .fetch(id).catch(() => null);

    if (!target) {
      return ctx.reply(msg(
        icon(E.Cross, "العضو غير موجود."),
        icon(E.Cross, "Member not found.")
      ));
    }

    if (
      !target.moderatable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    ) {
      return ctx.reply(msg(
        icon(E.Cross, "لا يمكنك تعديل حالة هذا العضو."),
        icon(E.Cross, "You cannot moderate this member.")
      ));
    }

    if (!target.isCommunicationDisabled()) {
      return ctx.reply(msg(
        icon(E.Cross, "هذا العضو غير مسكت."),
        icon(E.Cross, "This member is not timed out.")
      ));
    }

    try {
      await target.timeout(
        null,
        `Moderator: ${ctx.user.id}`
      );

      return ctx.reply(msg(
        icon(E.Check, `تم إلغاء إسكات ${target.user.username}.`),
        icon(E.Check, `Removed timeout from ${target.user.username}.`)
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        icon(E.Cross, "تعذر إلغاء الإسكات."),
        icon(E.Cross, "Failed to remove timeout.")
      ));
    }
  }
};