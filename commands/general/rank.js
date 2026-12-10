const { SlashCommandBuilder, AttachmentBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, MessageFlags } = require("discord.js");
const { getLevel, listLevels, required, MAX_LEVEL } = require("../../utils/levels");
const { getVoiceLevel, listVoiceLevels } = require("../../utils/voice-levels");
const { getLanguage } = require("../../utils/language");
const { renderRankCard } = require("../../utils/cards");
const leveling = require("../../systems/leveling");

async function payload(guild, user, ownerId, type, language) {
    const member = guild.members.cache.get(user.id) || await guild.members.fetch(user.id).catch(() => null);
    if (!member) return { content: language === "ar" ? "لم أجد هذا العضو." : "Member not found." };
    const voice = type === "voice";
    const data = voice ? getVoiceLevel(guild.id, user.id) : getLevel(guild.id, user.id);
    const all = voice ? listVoiceLevels(guild.id, Infinity) : listLevels(guild.id, Infinity);
    const index = all.findIndex(item => item.userId === user.id);
    const rank = index < 0 ? all.length + 1 : index + 1;
    const need = data.level >= MAX_LEVEL ? required(MAX_LEVEL) : required(data.level);
    const buffer = await renderRankCard({ member, level: data.level, xp: data.xp, required: need, rank, type, language });
    const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder().setCustomId(`rank:${ownerId}:${user.id}:text`).setLabel(language === "ar" ? "كتابي" : "Text").setStyle(ButtonStyle.Primary).setDisabled(!voice),
        new ButtonBuilder().setCustomId(`rank:${ownerId}:${user.id}:voice`).setLabel(language === "ar" ? "صوتي" : "Voice").setStyle(ButtonStyle.Primary).setDisabled(voice)
    );
    return { files: [new AttachmentBuilder(buffer, { name: `rank-${type}.png` })], components: [row] };
}

module.exports = {
    data: new SlashCommandBuilder().setName("rank").setDescription("Display your text or voice rank")
        .addUserOption(option => option.setName("user").setDescription("Select a member").setRequired(false)),
    private: false,
    onMessage: leveling,
    async execute(ctx) {
        const user = ctx.type === "slash" ? ctx.interaction.options.getUser("user") || ctx.user : ctx.message.mentions.users.first() || ctx.user;
        const language = await getLanguage(ctx);
        if (user.bot) return ctx.reply({ content: language === "ar" ? "لا تمتلك البوتات مستويات." : "Bots do not have levels." });
        return ctx.reply(await payload(ctx.guild, user, ctx.user.id, "text", language));
    },
    async component(interaction) {
        const [, ownerId, targetId, type] = interaction.customId.split(":");
        const language = await getLanguage({ guild: interaction.guild, user: interaction.user });
        if (interaction.user.id !== ownerId) return interaction.reply({ content: language === "ar" ? "يمكن لصاحب الأمر فقط تبديل البطاقة." : "Only the command owner can switch this card.", flags: MessageFlags.Ephemeral });
        const target = await interaction.client.users.fetch(targetId).catch(() => interaction.user);
        const payloadData = await payload(interaction.guild, target, ownerId, type, language);
        return interaction.update(payloadData);
    }
};
