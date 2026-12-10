const { AttachmentBuilder } = require("discord.js");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");
const { renderMemberCard } = require("../utils/cards");

module.exports = async function goodbye(member) {
    const guild = member.guild;
    const settings = getSettings(guild.id);
    const channel = guild.channels.cache.get(settings.goodbyeChannel);
    if (!channel?.isTextBased()) return;
    const language = await getLanguage({ guild, user: guild.client.user });
    const buffer = await renderMemberCard({ member, guild, type: "goodbye", language });
    await channel.send({ files: [new AttachmentBuilder(buffer, { name: "goodbye.png" })] });
};
