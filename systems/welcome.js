const { COLOR, E, icon } = require("../utils/ui");
const { EmbedBuilder } = require("discord.js");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

module.exports = async function welcome(member) {
  const guild = member.guild;
  const settings = getSettings(guild.id);

  const channel = guild.channels.cache.get(
    settings.welcomeChannel
  );

  if (!channel?.isTextBased()) return;

  const ar = getLanguage({
    guild,
    user: guild.client.user
  }) === "ar";

  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(icon(E.Welcome, ar ? "أهلًا بك!" : "Welcome!"))
    .setDescription(ar
      ? `مرحبًا <@${member.id}> في **${guild.name}**.`
      : `Welcome <@${member.id}> to **${guild.name}**.`)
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