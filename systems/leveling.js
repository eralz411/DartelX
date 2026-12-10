const { COLOR, E, icon } = require("../utils/ui");
const { EmbedBuilder } = require("discord.js");
const { addXP, MAX_LEVEL } = require("../utils/levels");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

module.exports = async function leveling(message) {
    if (!message.guild || message.author.bot) return;
    if (message.content.startsWith("!")) return;
    if (!message.content.trim()) return;

    const settings = getSettings(message.guild.id);

    if (settings.levelingEnabled === false) return;

    const result = addXP(
        message.guild.id,
        message.author.id,
        message.content
    );

    if (!result?.leveledUp) return;

    const lang = await getLanguage({
        guild: message.guild,
        user: message.author
    });

    const ar = lang === "ar";

    const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setAuthor({
            name: message.author.username,
            iconURL: message.author.displayAvatarURL()
        })
        .setTitle(icon(E.Trophy, ar ? "تهانينا!" : "Congratulations!"))
        .setDescription(
            ar
                ? `لقد وصلت إلى المستوى **${result.level}**!`
                : `You have reached level **${result.level}**!`
        )
        .setFooter({
            text: `DartelX • Level ${result.level}/${MAX_LEVEL}`
        })
        .setTimestamp();

    const channel = settings.levelingChannel
        ? message.guild.channels.cache.get(settings.levelingChannel)
        : message.channel;

    if (!channel?.isTextBased()) return;

    await channel.send({
        content: `<@${message.author.id}>`,
        embeds: [embed],
        allowedMentions: {
            users: [message.author.id]
        }
    });
};
