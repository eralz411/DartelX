const { addXP, MAX_LEVEL, cleanContent } = require("../utils/levels");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

module.exports = async function leveling(message) {
    if (!message.guild || message.author.bot || message.webhookId) return;
    if (!message.content || message.content.trim().startsWith("!")) return;
    if (!cleanContent(message.content)) return;

    const settings = getSettings(message.guild.id);
    if (settings.levelingEnabled === false) return;

    const result = addXP(message.guild.id, message.author.id, message.content);
    if (!result?.leveledUp) return;

    const ar = await getLanguage({ guild: message.guild, user: message.author }) === "ar";
    const channel = settings.levelingChannel
        ? message.guild.channels.cache.get(settings.levelingChannel)
        : message.channel;
    if (!channel?.isTextBased()) return;

    const content = ar
        ? `<@${message.author.id}>، لقد وصلت إلى المستوى ${result.level}!`
        : `<@${message.author.id}>, you have reached level ${result.level}!`;

    await channel.send({
        content,
        allowedMentions: { users: [message.author.id] }
    });
};

module.exports.MAX_LEVEL = MAX_LEVEL;
