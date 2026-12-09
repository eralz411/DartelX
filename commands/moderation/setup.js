const {
    SlashCommandBuilder,
    PermissionFlagsBits,
    MessageFlags,
    EmbedBuilder,
    ActionRowBuilder,
    StringSelectMenuBuilder,
    ChannelSelectMenuBuilder,
    RoleSelectMenuBuilder,
    ButtonBuilder,
    ButtonStyle,
    ChannelType
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

const {
    getSettings,
    setSetting
} = require("../../utils/settings");

const { sendPanel } = require("../../systems/tickets");

const COLOR = "#8B5CF6";

const options = [
    ["ticketPanel", "Ticket Panel", "لوحة التذاكر", "🎫"],
    ["ticketCategory", "Ticket Category", "تصنيف التذاكر", "📁"],
    ["supportRole", "Support Role", "رتبة الدعم", "🛡️"],
    ["transcriptChannel", "Transcripts", "سجل التذاكر", "📄"],
    ["welcomeChannel", "Welcome", "الترحيب", "👋"],
    ["goodbyeChannel", "Goodbye", "المغادرة", "🚪"],
    ["logChannel", "Logs", "السجلات", "📋"],
    ["suggestChannel", "Suggestions", "الاقتراحات", "💡"],
    ["levelingEnabled", "Leveling System", "نظام المستويات", "📈"],
    ["levelingChannel", "Level Up Channel", "قناة التهنئة", "🏆"],
    ["publishPanel", "Publish Ticket Panel", "نشر لوحة التذاكر", "📨"]
];

function buildPanel(guild, user) {
    const ar = getLanguage({ guild, user }) === "ar";
    const t = (a, e) => ar ? a : e;

    const settings = getSettings(guild.id);

    const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setAuthor({
            name: guild.client.user.username,
            iconURL: guild.client.user.displayAvatarURL()
        })
        .setTitle(t(
            "إعدادات الخادم",
            "Server Configuration"
        ))
        .setDescription(
            options
                .filter(x => x[0] !== "publishPanel")
                .map(([key, en, arabic, emoji]) => {
                    const value = settings[key];

                    let display;

                    if (key === "levelingEnabled") {
                        display = value === false
                            ? t("🔴 معطل", "🔴 Disabled")
                            : t("🟢 مفعل", "🟢 Enabled");
                    } else if (value) {
                        display = key === "supportRole"
                            ? `<@&${value}>`
                            : `<#${value}>`;
                    } else if (key === "levelingChannel") {
                        display = t(
                            "قناة الرسالة الحالية",
                            "Current message channel"
                        );
                    } else {
                        display = t(
                            "غير محدد",
                            "Not configured"
                        );
                    }

                    return `${emoji} **${ar ? arabic : en}**\n${display}`;
                })
                .join("\n\n")
        )
        .setFooter({
            text: `${guild.client.user.username} • Configuration`
        });

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`setup:${user.id}:menu`)
        .setPlaceholder(t(
            "اختر الإعداد المطلوب",
            "Select a setting"
        ))
        .addOptions(
            options.map(([key, en, arabic, emoji]) => ({
                label: ar ? arabic : en,
                value: key,
                emoji
            }))
        );

    return {
        embeds: [embed],
        components: [
            new ActionRowBuilder().addComponents(menu)
        ]
    };
}

function navigation(owner, ar, key = null) {
    const row = new ActionRowBuilder();

    if (key) {
        row.addComponents(
            new ButtonBuilder()
                .setCustomId(`setup:${owner}:reset:${key}`)
                .setLabel(ar ? "إزالة الإعداد" : "Reset Setting")
                .setStyle(ButtonStyle.Danger)
        );
    }

    row.addComponents(
        new ButtonBuilder()
            .setCustomId(`setup:${owner}:back`)
            .setLabel(ar ? "رجوع" : "Back")
            .setStyle(ButtonStyle.Secondary)
    );

    return row;
}

module.exports = {
    private: true,

    data: new SlashCommandBuilder()
        .setName("setup")
        .setDescription("Configure server systems")
        .setDescriptionLocalizations({
            ar: "إعداد أنظمة الخادم"
        })
        .setDefaultMemberPermissions(
            PermissionFlagsBits.Administrator
        ),

    async execute(ctx) {
        const ar = getLanguage(ctx) === "ar";

        if (!ctx.member.permissions.has(
            PermissionFlagsBits.Administrator
        )) {
            return ctx.reply(
                ar
                    ? "❌ هذا الأمر مخصص للإدارة."
                    : "❌ Administrator only."
            );
        }

        return ctx.reply(
            buildPanel(ctx.guild, ctx.user)
        );
    },

    async component(interaction) {
        const [, owner, action, extra] =
            interaction.customId.split(":");

        const guild = interaction.guild;
        const user = interaction.user;

        const ar = getLanguage({ guild, user }) === "ar";
        const t = (a, e) => ar ? a : e;

        const say = content => interaction.reply({
            content,
            flags: MessageFlags.Ephemeral
        });

        const refresh = () =>
            interaction.update(buildPanel(guild, user));

        if (
            user.id !== owner ||
            !interaction.memberPermissions?.has(
                PermissionFlagsBits.Administrator
            )
        ) {
            return say(t(
                "❌ لا تملك الصلاحية.",
                "❌ Access denied."
            ));
        }

        if (action === "back") {
            return refresh();
        }

        if (action === "reset") {
            const valid = options.some(x =>
                x[0] === extra &&
                !["publishPanel", "levelingEnabled"].includes(extra)
            );

            if (!valid) return;

            setSetting(guild.id, extra, null);

            return refresh();
        }

        if (action === "menu") {
            const key = interaction.values[0];

            if (!options.some(x => x[0] === key)) {
                return;
            }

            if (key === "publishPanel") {
                await interaction.deferUpdate();

                let result = false;

                try {
                    result = await sendPanel(guild);
                } catch (error) {
                    console.error(error);
                }

                return interaction.followUp({
                    content: result
                        ? t(
                            "✅ تم نشر لوحة التذاكر.",
                            "✅ Ticket panel published."
                        )
                        : t(
                            "❌ تحقق من إعدادات التذاكر والصلاحيات.",
                            "❌ Check ticket settings and permissions."
                        ),
                    flags: MessageFlags.Ephemeral
                });
            }

            if (key === "levelingEnabled") {
                const settings = getSettings(guild.id);
                const enabled = settings.levelingEnabled !== false;

                const menu = new StringSelectMenuBuilder()
                    .setCustomId(`setup:${owner}:levelingEnabled`)
                    .setPlaceholder(t(
                        "اختر حالة النظام",
                        "Select system status"
                    ))
                    .addOptions(
                        {
                            label: t("تفعيل", "Enable"),
                            value: "enabled",
                            emoji: "🟢",
                            default: enabled
                        },
                        {
                            label: t("تعطيل", "Disable"),
                            value: "disabled",
                            emoji: "🔴",
                            default: !enabled
                        }
                    );

                return interaction.update({
                    components: [
                        new ActionRowBuilder().addComponents(menu),
                        navigation(owner, ar)
                    ]
                });
            }

            const menu = key === "supportRole"
                ? new RoleSelectMenuBuilder()
                : new ChannelSelectMenuBuilder()
                    .addChannelTypes(
                        key === "ticketCategory"
                            ? ChannelType.GuildCategory
                            : ChannelType.GuildText
                    );

            menu
                .setCustomId(`setup:${owner}:${key}`)
                .setPlaceholder(t(
                    "اختر الإعداد",
                    "Select a value"
                ))
                .setMinValues(1)
                .setMaxValues(1);

            return interaction.update({
                components: [
                    new ActionRowBuilder().addComponents(menu),
                    navigation(owner, ar, key)
                ]
            });
        }

        if (action === "levelingEnabled") {
            const value = interaction.values?.[0];

            if (!["enabled", "disabled"].includes(value)) {
                return;
            }

            setSetting(
                guild.id,
                "levelingEnabled",
                value === "enabled"
            );

            return refresh();
        }

        if (!options.some(x =>
            x[0] === action &&
            x[0] !== "publishPanel"
        )) return;

        const value = interaction.values?.[0];

        if (!value) return;

        if (action === "supportRole") {
            if (value === guild.id) {
                return say(t(
                    "❌ اختر رتبة دعم مخصصة.",
                    "❌ Select a dedicated support role."
                ));
            }
        } else {
            const channel = guild.channels.cache.get(value);

            if (!channel) {
                return say(t(
                    "❌ القناة غير موجودة.",
                    "❌ Channel not found."
                ));
            }

            if (action !== "ticketCategory") {
                const permissions = channel.permissionsFor(
                    guild.members.me
                );

                if (!permissions?.has([
                    PermissionFlagsBits.ViewChannel,
                    PermissionFlagsBits.SendMessages,
                    PermissionFlagsBits.EmbedLinks
                ])) {
                    return say(t(
                        "❌ لا أملك الصلاحيات المطلوبة في هذه القناة.",
                        "❌ I lack the required channel permissions."
                    ));
                }

                if (
                    action === "transcriptChannel" &&
                    !permissions.has(PermissionFlagsBits.AttachFiles)
                ) {
                    return say(t(
                        "❌ أحتاج صلاحية إرفاق الملفات.",
                        "❌ Attach Files permission is required."
                    ));
                }
            }

            if (["transcriptChannel", "logChannel"].includes(action)) {
                if (channel.permissionsFor(guild.roles.everyone)
                    ?.has(PermissionFlagsBits.ViewChannel)) {
                    return say(t(
                        "❌ اختر قناة خاصة بالإدارة لحماية خصوصية الأعضاء.",
                        "❌ Select a private staff channel to protect member privacy."
                    ));
                }
            }
        }

        setSetting(guild.id, action, value);

        return refresh();
    }
};
