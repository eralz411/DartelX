const { COLOR, E, icon } = require("../../utils/ui");
const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

const moderation = [
    "ban",
    "unban",
    "kick",
    "timeout",
    "untimeout",
    "clear",
    "lock",
    "unlock",
    "slowmode",
    "warn",
    "warnings",
    "clearwarns",
    "role",
    "nickname",
    "join",
    "leave",
    "add-reply"
];

const systems = [
    "setup",
    "rank",
    "leaderboard",
    "suggest",
    "afk"
];

function categoryOf(name) {
    if (moderation.includes(name)) return "moderation";
    if (systems.includes(name)) return "systems";
    return "general";
}

function build(client, owner, ar, category = "home") {
    const commands = [...client.commands.values()];

    const names = {
        general: ar ? "الأوامر العامة" : "General Commands",
        moderation: ar ? "أوامر الإدارة" : "Moderation Commands",
        systems: ar ? "الأنظمة" : "Systems"
    };

    const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setAuthor({
            name: client.user.username,
            iconURL: client.user.displayAvatarURL()
        })
        .setThumbnail(client.user.displayAvatarURL())
        .setFooter({
            text: `${client.user.username} • Help Center`
        });

    if (category === "home") {
        const total = commands.length;

        embed
            .setTitle(icon(E.Menu, ar ? "مركز المساعدة" : "Help Center"))
            .setDescription(
                ar
                    ? "اختر إحدى الفئات أدناه لاستعراض الأوامر."
                    : "Select a category below to explore commands."
            )
            .addFields(
                {
                    name: ar ? "إجمالي الأوامر والوظائف" : "Total Commands & Actions",
                    value: `**${total}**`,
                    inline: true
                },
                {
                    name: "Prefix",
                    value: "`!`",
                    inline: true
                },
                {
                    name: "Slash",
                    value: "`/`",
                    inline: true
                }
            );

        for (const key of Object.keys(names)) {
            let count = commands.filter(
                c => categoryOf(c.data.name) === key
            ).length;


            embed.addFields({
                name: names[key],
                value: ar
                    ? `${count} أمر`
                    : `${count} commands`,
                inline: true
            });
        }
    } else {
        const list = commands.filter(
            c => categoryOf(c.data.name) === category
        );

        embed
            .setTitle(icon(E.Menu, names[category]))
            .setDescription(
                list.length
                    ? list.map(c =>
                        `\`!${c.data.name}\` • \`/${c.data.name}\``
                    ).join("\n")
                    : (ar ? "لا توجد أوامر." : "No commands.")
            );

        if (
            category === "moderation" &&
            client.commands.has("add-reply")
        ) {
            embed.addFields({
                name: ar
                    ? "نظام الردود التلقائية"
                    : "Auto Reply System",
                value: ar
                    ? [
                        "إضافة الردود",
                        "عرض جميع الردود",
                        "تعديل الردود",
                        "حذف الردود",
                        "تحديد رتبة",
                        "تحديد روم",
                        "مطابقة كاملة أو جزئية",
                        "تفعيل وتعطيل الردود"
                    ].join("\n")
                    : [
                        "Add replies",
                        "View all replies",
                        "Edit replies",
                        "Delete replies",
                        "Role restrictions",
                        "Channel restrictions",
                        "Exact or partial matching",
                        "Enable or disable replies"
                    ].join("\n")
            });
        }

        if (
            category === "systems" &&
            (client.commands.has("rank") || client.commands.has("leaderboard"))
        ) {
            embed.addFields({
                name: ar
                    ? "نظام المستويات"
                    : "Leveling System",
                value: ar
                    ? "اكتسب الخبرة واعرض بطاقة Text أو Voice والترتيب العام باستخدام rank و leaderboard."
                    : "Earn Text or Voice XP and view your rank card and leaderboard with rank and leaderboard."
            });
        }
    }

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`help:${owner}:category`)
        .setPlaceholder(
            ar ? "اختر الفئة" : "Select a category"
        )
        .addOptions(
            {
                label: ar ? "الرئيسية" : "Home",
                value: "home",
                emoji: icon(E.Home),
                default: category === "home"
            },
            {
                label: names.general,
                value: "general",
                emoji: icon(E.Logs),
                default: category === "general"
            },
            {
                label: names.moderation,
                value: "moderation",
                emoji: icon(E.ShieldCheck),
                default: category === "moderation"
            },
            {
                label: names.systems,
                value: "systems",
                emoji: icon(E.Settings),
                default: category === "systems"
            }
        );

    return {
        embeds: [embed],
        components: [
            new ActionRowBuilder().addComponents(menu)
        ]
    };
}

module.exports = {
    data: new SlashCommandBuilder()
        .setName("help")
        .setDescription("Display the help center"),

    private: false,

    async execute(ctx) {
        const ar = (await getLanguage(ctx)) === "ar";

        return ctx.reply(
            build(ctx.client, ctx.user.id, ar)
        );
    },

    async component(interaction, client) {
        const owner = interaction.customId.split(":")[1];

        const ar = (await getLanguage({
            guild: interaction.guild,
            user: interaction.user
        })) === "ar";

        if (interaction.user.id !== owner) {
            return interaction.reply({
                content: ar
                    ? "هذه القائمة ليست لك."
                    : "This menu is not yours.",
                flags: MessageFlags.Ephemeral
            });
        }

        return interaction.update(
            build(
                client,
                owner,
                ar,
                interaction.values[0]
            )
        );
    }
};
