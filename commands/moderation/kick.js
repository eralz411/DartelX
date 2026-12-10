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
    .setName("kick")
    .setDescription("Kick a member")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.KickMembers
    )
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Member to kick")
        .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const msg = (arabic, english) =>
      ar ? arabic : english;

    if (!ctx.member.permissions.has(
      PermissionFlagsBits.KickMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا تملك صلاحية الطرد."),
        icon(E.Cross, "You lack kick permissions.")
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.KickMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا أملك صلاحية الطرد."),
        icon(E.Cross, "I lack kick permissions.")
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
      target.id === ctx.user.id ||
      target.id === ctx.client.user.id ||
      target.id === ctx.guild.ownerId ||
      !target.kickable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    ) {
      return ctx.reply(msg(
        icon(E.Cross, "لا يمكنك طرد هذا العضو."),
        icon(E.Cross, "You cannot kick this member.")
      ));
    }

    try {
      await target.kick(
        `Moderator: ${ctx.user.id}`
      );

      return ctx.reply(msg(
        icon(E.Check, `تم طرد ${target.user.username} بنجاح.`),
        icon(E.Check, `Successfully kicked ${target.user.username}.`)
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        icon(E.Cross, "تعذر طرد العضو."),
        icon(E.Cross, "Failed to kick the member.")
      ));
    }
  }
};