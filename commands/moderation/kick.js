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
    .setDescriptionLocalizations({
      ar: "طرد عضو من الخادم"
    })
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
        "❌ لا تملك صلاحية الطرد.",
        "❌ You lack kick permissions."
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.KickMembers
    )) {
      return ctx.reply(msg(
        "❌ لا أملك صلاحية الطرد.",
        "❌ I lack kick permissions."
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
        "❌ لا يمكنك طرد هذا العضو.",
        "❌ You cannot kick this member."
      ));
    }

    try {
      await target.kick(
        `Moderator: ${ctx.user.id}`
      );

      return ctx.reply(msg(
        `✅ تم طرد ${target.user.username} بنجاح.`,
        `✅ Successfully kicked ${target.user.username}.`
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        "❌ تعذر طرد العضو.",
        "❌ Failed to kick the member."
      ));
    }
  }
};