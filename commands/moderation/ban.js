const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("ban")
    .setDescription("Ban a member")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.BanMembers
    )
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Member to ban")
        .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const msg = (arabic, english) =>
      ar ? arabic : english;

    if (!ctx.member.permissions.has(
      PermissionFlagsBits.BanMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا تملك صلاحية الحظر."),
        icon(E.Cross, "You lack ban permissions.")
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.BanMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا أملك صلاحية الحظر."),
        icon(E.Cross, "I lack ban permissions.")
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
        flags: 64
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
      target.id === ctx.user.id ||
      target.id === ctx.client.user.id ||
      target.id === ctx.guild.ownerId ||
      !target.bannable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    ) {
      return ctx.reply(msg(
        icon(E.Cross, "لا يمكنك حظر هذا العضو."),
        icon(E.Cross, "You cannot ban this member.")
      ));
    }

    try {
      await target.ban({
        reason: `Moderator: ${ctx.user.id}`
      });

      return ctx.reply(msg(
        icon(E.Check, `تم حظر ${target.user.username} بنجاح.`),
        icon(E.Check, `Successfully banned ${target.user.username}.`)
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        icon(E.Cross, "تعذر حظر العضو."),
        icon(E.Cross, "Failed to ban the member.")
      ));
    }
  }
};