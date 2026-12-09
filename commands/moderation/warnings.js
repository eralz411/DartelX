const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");
const { getWarnings } = require("../../utils/warnings");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("warnings")
    .setDescription("View member warnings")
    .setDescriptionLocalizations({
      ar: "عرض تحذيرات عضو"
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ModerateMembers
    )
    .addUserOption(o => o
      .setName("user")
      .setDescription("Member")
      .setRequired(true)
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

    if (!id || !/^\d{17,20}$/.test(id))
      return ctx.reply(t("❌ حدد عضوًا.", "❌ Specify a member."));

    const warnings = getWarnings(ctx.guild.id, id);

    if (!warnings.length)
      return ctx.reply(t(
        "✅ لا توجد تحذيرات.",
        "✅ No warnings found."
      ));

    const recent = warnings.slice(-10).reverse();

    const description = recent.map((w, i) =>
      `**#${warnings.length - i}** — ${w.reason}\n` +
      `<@${w.moderator}> • <t:${Math.floor(w.date / 1000)}:R>`
    ).join("\n\n");

    const embed = new EmbedBuilder()
      .setColor("#A46A4E")
      .setTitle(t("سجل التحذيرات", "Warning History"))
      .setDescription(description)
      .setFooter({
        text: t(
          `إجمالي التحذيرات: ${warnings.length}`,
          `Total warnings: ${warnings.length}`
        )
      });

    return ctx.reply({ embeds: [embed] });
  }
};