const { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const { COLOR, E, icon } = require("../../utils/ui");
const { listLevels } = require("../../utils/levels");
const { listVoiceLevels } = require("../../utils/voice-levels");
const { getLanguage } = require("../../utils/language");

async function build(guild, ownerId, type, language) {
    const ar = language === "ar";
    const rows = type === "voice" ? listVoiceLevels(guild.id, 10) : listLevels(guild.id, 10);
    const description = rows.length ? rows.map((entry, index) => {
        const member = guild.members.cache.get(entry.userId);
        const name = member?.displayName || member?.user?.username || entry.userId;
        const medal = index < 3 ? `**#${String(index + 1).padStart(2, "0")}**` : `#${String(index + 1).padStart(2, "0")}`;
        const xpLabel = type === "voice" ? (ar ? "دقيقة" : "min") : "XP";
        const extra = type === "voice" ? `${entry.minutes} ${xpLabel}` : `${entry.xp} ${xpLabel}`;
        return `${medal} <@${entry.userId}> **${name}** — ${ar ? "المستوى" : "Level"} ${entry.level} • ${extra}`;
    }).join("\n") : (ar ? "لا توجد بيانات بعد." : "No ranking data yet.");
    const embed = new EmbedBuilder().setColor(COLOR)
        .setTitle(icon(E.Trophy, type === "voice" ? (ar ? "المتصدرون صوتيًا" : "Voice Leaderboard") : (ar ? "المتصدرون كتابيًا" : "Text Leaderboard")))
        .setDescription(description)
        .setFooter({ text: `DartelX • Top 10 • ${type === "voice" ? "Voice" : "Text"}` });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`leaderboard:${ownerId}:text`).setLabel(ar ? "كتابي" : "Text").setStyle(ButtonStyle.Primary).setDisabled(type === "text"),
        new ButtonBuilder().setCustomId(`leaderboard:${ownerId}:voice`).setLabel(ar ? "صوتي" : "Voice").setStyle(ButtonStyle.Primary).setDisabled(type === "voice")
    );
    return { embeds: [embed], components: [row] };
}

module.exports = {
    data: new SlashCommandBuilder().setName("leaderboard").setDescription("Show the top 10 text and voice members"),
    private: false,
    async execute(ctx) { return ctx.reply(await build(ctx.guild, ctx.user.id, "text", await getLanguage(ctx))); },
    async component(interaction) {
        const [, ownerId, type] = interaction.customId.split(":");
        const language = await getLanguage({ guild: interaction.guild, user: interaction.user });
        if (interaction.user.id !== ownerId) return interaction.reply({ content: language === "ar" ? "يمكن لصاحب الأمر فقط تبديل هذا الترتيب." : "Only the command owner can switch this leaderboard.", flags: MessageFlags.Ephemeral });
        return interaction.update(await build(interaction.guild, ownerId, type, language));
    }
};
