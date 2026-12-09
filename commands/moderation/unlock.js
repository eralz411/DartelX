const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("unlock")
    .setDescription("Unlock the channel")
    .setDescriptionLocalizations({
      ar: "فتح القناة"
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageChannels
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    if (!ctx.channel.permissionsFor(ctx.member)?.has(
      PermissionFlagsBits.ManageChannels
    ))
      return ctx.reply(t("❌ لا تملك الصلاحية.", "❌ Missing permission."));

    if (!ctx.channel.permissionsFor(ctx.guild.members.me)?.has(
      PermissionFlagsBits.ManageRoles
    ))
      return ctx.reply(t("❌ لا أملك الصلاحية.", "❌ Bot lacks permission."));

    if (!ctx.channel.permissionOverwrites)
      return ctx.reply(t("❌ قناة غير مدعومة.", "❌ Unsupported channel."));

    await ctx.channel.permissionOverwrites.edit(
      ctx.guild.roles.everyone,
      { SendMessages: null }
    );

    return ctx.reply(t(
      "🔓 تم رفع قفل القناة.",
      "🔓 Channel unlocked."
    ));
  }
};