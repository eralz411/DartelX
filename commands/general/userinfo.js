const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("userinfo")
    .setDescription("Display user information")

    .addUserOption(o => o
      .setName("user")
      .setDescription("Select a user")
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    if (ctx.type === "slash")
      await ctx.interaction.deferReply();

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user")?.id || ctx.user.id
      : ctx.args[0]?.replace(/[<@!>]/g, "") || ctx.user.id;

    const member = await ctx.guild.members.fetch(id)
      .catch(() => null);

    if (!member)
      return ctx.reply(t(icon(E.Cross, "العضو غير موجود."), icon(E.Cross, "Member not found.")));

    const user = member.user;

    const roles = member.roles.cache
      .filter(r => r.id !== ctx.guild.id)
      .sort((a, b) => b.position - a.position)
      .map(r => `<@&${r.id}>`)
      .slice(0, 15)
      .join(" ");

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.User, t("معلومات العضو", "User Information")))
      .setThumbnail(user.displayAvatarURL({ size: 512 }))
      .addFields(
        { name: t("المستخدم", "Username"), value: user.username, inline: true },
        { name: "ID", value: user.id, inline: true },
        {
          name: t("إنشاء الحساب", "Account Created"),
          value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`
        },
        {
          name: t("الانضمام", "Joined Server"),
          value: member.joinedTimestamp
            ? `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`
            : t("غير معروف", "Unknown")
        },
        {
          name: t("الرتب", "Roles"),
          value: roles || t("لا توجد", "None")
        }
      )
      .setFooter({ text: "DartelX • User Info" })
      .setTimestamp();

    return ctx.reply({ embeds: [embed] });
  }
};