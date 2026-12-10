const { COLOR, E, icon } = require("../../utils/ui");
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

const options = [
    ["ticketPanel", "Ticket Panel", "لوحة التذاكر", icon(E.Ticket)],
    ["ticketCategory", "Ticket Category", "تصنيف التذاكر", icon(E.Folder)],
    ["supportRole", "Support Role", "رتبة الدعم", icon(E.ShieldCheck)],
    ["transcriptChannel", "Transcripts", "سجل التذاكر", icon(E.Transcript)],
    ["welcomeChannel", "Welcome", "الترحيب", icon(E.Welcome)],
    ["goodbyeChannel", "Goodbye", "المغادرة", icon(E.Goodbye)],
    ["logChannel", "Logs", "السجلات", icon(E.Logs)],
    ["suggestChannel", "Suggestions", "الاقتراحات", icon(E.Suggestion)],
    ["levelingEnabled", "Leveling System", "نظام المستويات", icon(E.Trophy)],
    ["levelingChannel", "Level Up Channel", "قناة التهنئة", icon(E.Trophy)],
    ["publishPanel", "Publish Ticket Panel", "نشر لوحة التذاكر", icon(E.Send)]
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
        .setTitle(icon(E.Settings, t(
            "إعدادات الخادم",
            "Server Configuration"
        )))
        .setDescription(
            options
                .filter(x => x[0] !== "publishPanel")
                .map(([key, en, arabic, emoji]) => {
                    const value = settings[key];

                    let display;

                    if (key === "levelingEnabled") {
                        display = value === false
                            ? t(icon(E.Cross, "معطل"), icon(E.Cross, "Disabled"))
                            : t(icon(E.Check, "مفعل"), icon(E.Check, "Enabled"));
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
                    ? icon(E.Cross, "هذا الأمر مخصص للإدارة.")
                    : icon(E.Cross, "Administrator only.")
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
                icon(E.Cross, "لا تملك الصلاحية."),
                icon(E.Cross, "Access denied.")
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
                            icon(E.Check, "تم نشر لوحة التذاكر."),
                            icon(E.Check, "Ticket panel published.")
                        )
                        : t(
                            icon(E.Cross, "تحقق من إعدادات التذاكر والصلاحيات."),
                            icon(E.Cross, "Check ticket settings and permissions.")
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
                            emoji: icon(E.Check),
                            default: enabled
                        },
                        {
                            label: t("تعطيل", "Disable"),
                            value: "disabled",
                            emoji: icon(E.Cross),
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
                    icon(E.Cross, "اختر رتبة دعم مخصصة."),
                    icon(E.Cross, "Select a dedicated support role.")
                ));
            }
        } else {
            const channel = guild.channels.cache.get(value);

            if (!channel) {
                return say(t(
                    icon(E.Cross, "القناة غير موجودة."),
                    icon(E.Cross, "Channel not found.")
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
                        icon(E.Cross, "لا أملك الصلاحيات المطلوبة في هذه القناة."),
                        icon(E.Cross, "I lack the required channel permissions.")
                    ));
                }

                if (
                    action === "transcriptChannel" &&
                    !permissions.has(PermissionFlagsBits.AttachFiles)
                ) {
                    return say(t(
                        icon(E.Cross, "أحتاج صلاحية إرفاق الملفات."),
                        icon(E.Cross, "Attach Files permission is required.")
                    ));
                }
            }

            if (["transcriptChannel", "logChannel"].includes(action)) {
                if (channel.permissionsFor(guild.roles.everyone)
                    ?.has(PermissionFlagsBits.ViewChannel)) {
                    return say(t(
                        icon(E.Cross, "اختر قناة خاصة بالإدارة لحماية خصوصية الأعضاء."),
                        icon(E.Cross, "Select a private staff channel to protect member privacy.")
                    ));
                }
            }
        }

        setSetting(guild.id, action, value);

        return refresh();
    }
};
