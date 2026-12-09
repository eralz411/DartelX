const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");
const { addWarning } = require("../../utils/warnings");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("warn")
    .setDescription("Warn a member")
    .setDescriptionLocalizations({
      ar: "تحذير عضو"
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ModerateMembers
    )
    .addUserOption(o => o
      .setName("user")
      .setDescription("Member")
      .setRequired(true)
    )
    .addStringOption(o => o
      .setName("reason")
      .setDescription("Warning reason")
      .setMaxLength(300)
      .setRequired(false)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    if (!ctx.member.permissions.has(
      PermissionFlagsBits.ModerateMembers
    ))
      return ctx.reply(t("❌ لا تملك الصلاحية.", "❌ Missing permission."));

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    const reason = (
      ctx.type === "slash"
        ? ctx.interaction.options.getString("reason")
        : ctx.args.slice(1).join(" ")
    )?.trim().slice(0, 300) || t("دون سبب", "No reason");

    if (!id || !/^\d{17,20}$/.test(id))
      return ctx.reply(t("❌ حدد عضوًا.", "❌ Specify a member."));

    if (ctx.type === "slash")
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

    const target = await ctx.guild.members.fetch(id)
      .catch(() => null);

    if (!target)
      return ctx.reply(t("❌ العضو غير موجود.", "❌ Member not found."));

    if (
      target.user.bot ||
      target.id === ctx.user.id ||
      target.id === ctx.guild.ownerId ||
      (
        ctx.user.id !== ctx.guild.ownerId &&
        target.roles.highest.comparePositionTo(
          ctx.member.roles.highest
        ) >= 0
      )
    )
      return ctx.reply(t("❌ لا يمكنك تحذير هذا العضو.", "❌ Cannot warn this member."));

    const count = addWarning(
      ctx.guild.id,
      id,
      ctx.user.id,
      reason
    );

    return ctx.reply(t(
      `⚠️ تم تحذير ${target.user.username}.\nالسبب: ${reason}\nالتحذيرات: ${count}`,
      `⚠️ Warned ${target.user.username}.\nReason: ${reason}\nWarnings: ${count}`
    ));
  }
};