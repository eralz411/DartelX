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
    .setDescriptionLocalizations({
      ar: "إسكات عضو مؤقتًا"
    })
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
        "❌ لا تملك الصلاحية المطلوبة.",
        "❌ You lack timeout permissions."
      ));
    }

    if (!ctx.guild.members.me.permissions.has(
      PermissionFlagsBits.ModerateMembers
    )) {
      return ctx.reply(msg(
        "❌ لا أملك الصلاحية المطلوبة.",
        "❌ I lack timeout permissions."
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
        "❌ يرجى تحديد عضو.",
        "❌ Please specify a member."
      ));
    }

    const match = duration?.match(/^(\d+)(s|m|h|d)$/i);

    if (!match) {
      return ctx.reply(msg(
        "❌ مدة غير صالحة. مثال: 10m",
        "❌ Invalid duration. Example: 10m"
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
        "❌ المدة المسموحة من ثانية إلى 28 يومًا.",
        "❌ Duration must be between 1 second and 28 days."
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
      !target.moderatable ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    ) {
      return ctx.reply(msg(
        "❌ لا يمكنك إسكات هذا العضو.",
        "❌ You cannot timeout this member."
      ));
    }

    try {
      await target.timeout(
        ms,
        `Moderator: ${ctx.user.id}`
      );

      return ctx.reply(msg(
        `✅ تم إسكات ${target.user.username} لمدة ${duration}.`,
        `✅ Timed out ${target.user.username} for ${duration}.`
      ));

    } catch (error) {
      console.error(error);

      return ctx.reply(msg(
        "❌ تعذر إسكات العضو.",
        "❌ Failed to timeout the member."
      ));
    }
  }
};