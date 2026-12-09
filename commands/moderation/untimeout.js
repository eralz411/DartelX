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
    .setDescriptionLocalizations({
      ar: "إلغاء الإسكات المؤقت لعضو"
    })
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
        "❌ لا تملك الصلاحية المطلوبة.",
        "❌ You lack the required permission."
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.ModerateMembers
    )) {
      return ctx.reply(msg(
        "❌ لا أملك الصلاحية المطلوبة.",
        "❌ I lack the required permission."
      ));
    }

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    if (!id || !/^\d{17,20}$/.test(id)) {
      return ctx.reply(msg(
        "❌ يرجى تحديد عضو.",
        "❌ Please specify a member."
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
        "❌ العضو غير موجود.",
        "❌ Member not found."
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
        "❌ لا يمكنك تعديل حالة هذا العضو.",
        "❌ You cannot moderate this member."
      ));
    }

    if (!target.isCommunicationDisabled()) {
      return ctx.reply(msg(
        "❌ هذا العضو غير مسكت.",
        "❌ This member is not timed out."
      ));
    }

    try {
      await target.timeout(
        null,
        `Moderator: ${ctx.user.id}`
      );

      return ctx.reply(msg(
        `✅ تم إلغاء إسكات ${target.user.username}.`,
        `✅ Removed timeout from ${target.user.username}.`
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        "❌ تعذر إلغاء الإسكات.",
        "❌ Failed to remove timeout."
      ));
    }
  }
};