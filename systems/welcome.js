const { AttachmentBuilder } = require("discord.js");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");
const { renderMemberCard } = require("../utils/cards");

module.exports = async function welcome(member) {
    const guild = member.guild;
    const settings = getSettings(guild.id);
    const channel = guild.channels.cache.get(settings.welcomeChannel);
    if (!channel?.isTextBased()) return;
    const language = await getLanguage({ guild, user: guild.client.user });
    const buffer = await renderMemberCard({ member, guild, type: "welcome", language });
    await channel.send({
        content: `<@${member.id}>`,
        files: [new AttachmentBuilder(buffer, { name: "welcome.png" })],
        allowedMentions: { users: [member.id] }
    });
};
