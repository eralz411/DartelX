const { COLOR, E, icon } = require("../utils/ui");
const { EmbedBuilder } = require("discord.js");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

module.exports = async function goodbye(member) {
  const guild = member.guild;
  const settings = getSettings(guild.id);

  const channel = guild.channels.cache.get(
    settings.goodbyeChannel
  );

  if (!channel?.isTextBased()) return;

  const ar = getLanguage({
    guild,
    user: guild.client.user
  }) === "ar";

  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(icon(E.Goodbye, ar ? "إلى اللقاء!" : "Goodbye!"))
    .setDescription(ar
      ? `غادر **${member.user.username}** الخادم.`
      : `**${member.user.username}** has left the server.`)
    .setThumbnail(
      member.user.displayAvatarURL({ size: 512 })
    )
    .setFooter({
      text: ar
        ? `عدد الأعضاء: ${guild.memberCount}`
        : `Members: ${guild.memberCount}`
    })
    .setTimestamp();

  await channel.send({ embeds: [embed] });
};