const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  PermissionFlagsBits
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("lock")
    .setDescription("Lock the channel")

    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageChannels
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    if (!ctx.channel.permissionsFor(ctx.member)?.has(
      PermissionFlagsBits.ManageChannels
    ))
      return ctx.reply(t(icon(E.Cross, "لا تملك الصلاحية."), icon(E.Cross, "Missing permission.")));

    if (!ctx.channel.permissionsFor(ctx.guild.members.me)?.has(
      PermissionFlagsBits.ManageRoles
    ))
      return ctx.reply(t(icon(E.Cross, "لا أملك الصلاحية."), icon(E.Cross, "Bot lacks permission.")));

    if (!ctx.channel.permissionOverwrites)
      return ctx.reply(t(icon(E.Cross, "قناة غير مدعومة."), icon(E.Cross, "Unsupported channel.")));

    await ctx.channel.permissionOverwrites.edit(
      ctx.guild.roles.everyone,
      { SendMessages: false }
    );

    return ctx.reply(t(
      icon(E.Lock, "تم قفل القناة."),
      icon(E.Lock, "Channel locked.")
    ));
  }
};