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
    .setDescriptionLocalizations({
      ar: "حظر عضو من الخادم"
    })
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
        "❌ لا تملك صلاحية الحظر.",
        "❌ You lack ban permissions."
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.BanMembers
    )) {
      return ctx.reply(msg(
        "❌ لا أملك صلاحية الحظر.",
        "❌ I lack ban permissions."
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
        flags: 64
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
      !target.bannable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    ) {
      return ctx.reply(msg(
        "❌ لا يمكنك حظر هذا العضو.",
        "❌ You cannot ban this member."
      ));
    }

    try {
      await target.ban({
        reason: `Moderator: ${ctx.user.id}`
      });

      return ctx.reply(msg(
        `✅ تم حظر ${target.user.username} بنجاح.`,
        `✅ Successfully banned ${target.user.username}.`
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        "❌ تعذر حظر العضو.",
        "❌ Failed to ban the member."
      ));
    }
  }
};