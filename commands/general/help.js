const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

const COLOR = "#8B5CF6";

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
    "suggest",
    "afk"
];

const music = [
    ["play", "تشغيل مقطع صوتي", "Play audio"],
    ["pause", "إيقاف مؤقت", "Pause playback"],
    ["resume", "استئناف التشغيل", "Resume playback"],
    ["skip", "تخطي المقطع", "Skip track"],
    ["stop", "إيقاف التشغيل", "Stop playback"],
    ["queue", "قائمة الانتظار", "View queue"],
    ["loop", "تكرار المقطع", "Loop track"],
    ["volume", "مستوى الصوت", "Adjust volume"],
    ["nowplaying", "المقطع الحالي", "Current track"],
    ["shuffle", "خلط القائمة", "Shuffle queue"]
];

function categoryOf(name) {
    if (name === "music") return "music";
    if (moderation.includes(name)) return "moderation";
    if (systems.includes(name)) return "systems";
    return "general";
}

function build(client, owner, ar, category = "home") {
    const commands = [...client.commands.values()];

    const names = {
        general: ar ? "الأوامر العامة" : "General Commands",
        moderation: ar ? "أوامر الإدارة" : "Moderation Commands",
        systems: ar ? "الأنظمة" : "Systems",
        music: ar ? "الموسيقى" : "Music Commands"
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
        const total = commands.length +
            (client.commands.has("music") ? music.length - 1 : 0);

        embed
            .setTitle(ar ? "مركز المساعدة" : "Help Center")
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

            if (key === "music" && count > 0) {
                count = music.length;
            }

            embed.addFields({
                name: names[key],
                value: ar
                    ? `${count} أمر`
                    : `${count} commands`,
                inline: true
            });
        }
    } else if (category === "music") {
        embed.setTitle(names.music);

        if (!client.commands.has("music")) {
            embed.setDescription(
                ar
                    ? "نظام الموسيقى غير متاح حاليًا."
                    : "Music is currently unavailable."
            );
        } else {
            embed.setDescription(
                music.map(([name, arabic, english]) =>
                    `**\`!music ${name}\` • \`/music ${name}\`**\n${ar ? arabic : english}`
                ).join("\n\n")
            );
        }
    } else {
        const list = commands.filter(
            c => categoryOf(c.data.name) === category
        );

        embed
            .setTitle(names[category])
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
            client.commands.has("rank")
        ) {
            embed.addFields({
                name: ar
                    ? "نظام المستويات"
                    : "Leveling System",
                value: ar
                    ? "اكتسب الخبرة واعرض مستواك ونسبة تقدمك باستخدام أمر rank."
                    : "Earn XP and view your level and progress using rank."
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
                emoji: "🏠",
                default: category === "home"
            },
            {
                label: names.general,
                value: "general",
                emoji: "📋",
                default: category === "general"
            },
            {
                label: names.moderation,
                value: "moderation",
                emoji: "🛡️",
                default: category === "moderation"
            },
            {
                label: names.systems,
                value: "systems",
                emoji: "⚙️",
                default: category === "systems"
            },
            {
                label: names.music,
                value: "music",
                emoji: "🎵",
                default: category === "music"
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