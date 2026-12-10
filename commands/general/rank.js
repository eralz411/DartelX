const { COLOR, E, icon } = require("../../utils/ui");
const {
    SlashCommandBuilder,
    EmbedBuilder
} = require("discord.js");

const {
    getLevel,
    required,
    MAX_LEVEL
} = require("../../utils/levels");

const { getLanguage } = require("../../utils/language");
const leveling = require("../../systems/leveling");

module.exports = {
    data: new SlashCommandBuilder()
        .setName("rank")
        .setDescription("Display level and experience")
        .addUserOption(option =>
            option
                .setName("user")
                .setDescription("Select a member")
                .setRequired(false)
        ),

    private: false,

    onMessage: leveling,

    async execute(ctx) {
        const user = ctx.type === "slash"
            ? ctx.interaction.options.getUser("user") || ctx.user
            : ctx.message.mentions.users.first() || ctx.user;

        const ar = (await getLanguage(ctx)) === "ar";

        if (user.bot) {
            return ctx.reply({
                content: ar
                    ? "لا تمتلك البوتات مستويات."
                    : "Bots do not have levels."
            });
        }

        const data = getLevel(ctx.guild.id, user.id);

        const need = required(data.level);

        const percentage = data.level >= MAX_LEVEL
            ? 100
            : Math.min(100, data.xp / need * 100);

        const filled = Math.floor(percentage / 10);

        const bar =
            "█".repeat(filled) +
            "░".repeat(10 - filled);

        const embed = new EmbedBuilder()
            .setColor(COLOR)
            .setAuthor({
                name: user.username,
                iconURL: user.displayAvatarURL()
            })
            .setTitle(icon(E.Rank, ar ? "المستوى والخبرة" : "Level Progress"))
            .setThumbnail(user.displayAvatarURL())
            .addFields(
                {
                    name: ar ? "المستوى" : "Level",
                    value: `**${data.level}**`,
                    inline: true
                },
                {
                    name: ar ? "الخبرة" : "Experience",
                    value: `**${data.xp} / ${need} XP**`,
                    inline: true
                },
                {
                    name: ar ? "التقدم" : "Progress",
                    value: `${bar} **${percentage.toFixed(2)}%**`
                }
            )
            .setFooter({
                text: "DartelX • Leveling System"
            });

        return ctx.reply({ embeds: [embed] });
    }
};