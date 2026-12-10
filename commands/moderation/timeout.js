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
    .setName("timeout")
    .setDescription("Timeout a member")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.ModerateMembers
    )
    .addUserOption(option =>
      option
        .setName("user")
        .setDescription("Member to timeout")
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName("duration")
        .setDescription("Duration: 10s, 5m, 2h, 1d")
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
        icon(E.Cross, "You lack timeout permissions.")
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.ModerateMembers
    )) {
      return ctx.reply(msg(
        icon(E.Cross, "لا أملك الصلاحية المطلوبة."),
        icon(E.Cross, "I lack timeout permissions.")
      ));
    }

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    const duration = ctx.type === "slash"
      ? ctx.interaction.options.getString("duration")
      : ctx.args[1];

    if (!id || !/^\d{17,20}$/.test(id)) {
      return ctx.reply(msg(
        icon(E.Cross, "يرجى تحديد عضو."),
        icon(E.Cross, "Please specify a member.")
      ));
    }

    const match = duration?.match(/^(\d+)(s|m|h|d)$/i);

    if (!match) {
      return ctx.reply(msg(
        icon(E.Cross, "مدة غير صالحة. مثال: 10m"),
        icon(E.Cross, "Invalid duration. Example: 10m")
      ));
    }

    const units = {
      s: 1000,
      m: 60000,
      h: 3600000,
      d: 86400000
    };

    const ms = Number(match[1]) *
      units[match[2].toLowerCase()];

    if (
      !Number.isSafeInteger(ms) ||
      ms < 1000 ||
      ms > 2419200000
    ) {
      return ctx.reply(msg(
        icon(E.Cross, "المدة المسموحة من ثانية إلى 28 يومًا."),
        icon(E.Cross, "Duration must be between 1 second and 28 days.")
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
      !target.moderatable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    ) {
      return ctx.reply(msg(
        icon(E.Cross, "لا يمكنك إسكات هذا العضو."),
        icon(E.Cross, "You cannot timeout this member.")
      ));
    }

    try {
      await target.timeout(
        ms,
        `Moderator: ${ctx.user.id}`
      );

      return ctx.reply(msg(
        icon(E.Check, `تم إسكات ${target.user.username} لمدة ${duration}.`),
        icon(E.Check, `Timed out ${target.user.username} for ${duration}.`)
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        icon(E.Cross, "تعذر إسكات العضو."),
        icon(E.Cross, "Failed to timeout the member.")
      ));
    }
  }
};