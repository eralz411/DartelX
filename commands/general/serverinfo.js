const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("serverinfo")
    .setDescription("Display server information")
    ,

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;
    const guild = ctx.guild;

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.Info, guild.name))
      .addFields(
        { name: "ID", value: guild.id, inline: true },
        { name: t("المالك", "Owner"), value: `<@${guild.ownerId}>`, inline: true },
        { name: t("الأعضاء", "Members"), value: String(guild.memberCount), inline: true },
        { name: t("القنوات", "Channels"), value: String(guild.channels.cache.size), inline: true },
        { name: t("الرتب", "Roles"), value: String(guild.roles.cache.size - 1), inline: true },
        { name: "Boosts", value: String(guild.premiumSubscriptionCount || 0), inline: true },
        {
          name: t("تاريخ الإنشاء", "Created"),
          value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:D>`
        }
      )
      .setFooter({ text: "DartelX • Server Info" })
      .setTimestamp();

    const icon = guild.iconURL({ size: 512 });

    if (icon) embed.setThumbnail(icon);

    return ctx.reply({ embeds: [embed] });
  }
};