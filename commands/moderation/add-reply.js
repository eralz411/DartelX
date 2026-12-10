const { COLOR, E, icon } = require("../../utils/ui");
const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    StringSelectMenuBuilder,
    RoleSelectMenuBuilder,
    ChannelSelectMenuBuilder,
    ChannelType,
    ModalBuilder,
    TextInputBuilder,
    TextInputStyle,
    PermissionFlagsBits,
    MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

const {
    getReplies,
    addReply,
    updateReply,
    deleteReply,
    normalize,
    MAX_REPLIES
} = require("../../utils/autoreply");

const cooldowns = new Map();

function panel(guild, user) {
    const ar = getLanguage({ guild, user }) === "ar";
    const t = (a, e) => ar ? a : e;

    const replies = getReplies(guild.id);

    const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(icon(E.Reply, t("الردود التلقائية", "Auto Replies")))
        .setDescription(t(
            "تحكم بالردود التلقائية الخاصة بالخادم.",
            "Manage your server's automatic replies."
        ))
        .setFooter({ text: "DartelX • Auto Replies" })
        .addFields(
            {
                name: t("إجمالي الردود", "Total Replies"),
                value: `${replies.length}/${MAX_REPLIES}`,
                inline: true
            },
            {
                name: t("الردود المفعلة", "Active Replies"),
                value: String(
                    replies.filter(r => r.enabled).length
                ),
                inline: true
            }
        );

    const buttons = [
        ["add", "إضافة رد", "Add Reply", ButtonStyle.Success],
        ["list", "عرض الردود", "View Replies", ButtonStyle.Secondary],
        ["edit", "تعديل رد", "Edit Reply", ButtonStyle.Secondary],
        ["delete", "حذف رد", "Delete Reply", ButtonStyle.Danger],
        ["role", "تحديد رتبة", "Set Role", ButtonStyle.Secondary],
        ["channel", "تحديد قناة", "Set Channel", ButtonStyle.Secondary],
        ["mode", "نوع المطابقة", "Match Mode", ButtonStyle.Secondary],
        ["toggle", "تفعيل وتعطيل", "Enable / Disable", ButtonStyle.Secondary]
    ];

    const rows = [];

    for (let i = 0; i < buttons.length; i += 4) {
        rows.push(
            new ActionRowBuilder().addComponents(
                buttons.slice(i, i + 4).map(
                    ([action, arabic, english, style]) =>
                        new ButtonBuilder()
                            .setCustomId(
                                `add-reply:${user.id}:${action}`
                            )
                            .setLabel(t(arabic, english))
                            .setStyle(style)
                )
            )
        );
    }

    return {
        embeds: [embed],
        components: rows
    };
}

function modal(userId, ar, reply = null) {
    const t = (a, e) => ar ? a : e;

    const form = new ModalBuilder()
        .setCustomId(
            `add-reply:${userId}:save:${reply?.id || "new"}`
        )
        .setTitle(reply
            ? t("تعديل رد تلقائي", "Edit Auto Reply")
            : t("إضافة رد تلقائي", "Add Auto Reply")
        );

    const trigger = new TextInputBuilder()
        .setCustomId("trigger")
        .setLabel(t("الكلمة المطلوبة", "Trigger"))
        .setStyle(TextInputStyle.Short)
        .setMaxLength(100)
        .setRequired(true);

    if (reply) trigger.setValue(reply.trigger);

    form.addComponents(
        new ActionRowBuilder().addComponents(trigger)
    );

    for (let i = 0; i < 3; i++) {
        const input = new TextInputBuilder()
            .setCustomId(`response${i}`)
            .setLabel(t(`الرد ${i + 1}`, `Response ${i + 1}`))
            .setStyle(TextInputStyle.Paragraph)
            .setMaxLength(500)
            .setRequired(i === 0);

        if (reply?.responses[i]) {
            input.setValue(reply.responses[i]);
        }

        form.addComponents(
            new ActionRowBuilder().addComponents(input)
        );
    }

    return form;
}

function picker(interaction, action, page = 0) {
    const ar = getLanguage({
        guild: interaction.guild,
        user: interaction.user
    }) === "ar";

    const replies = getReplies(interaction.guild.id);
    const owner = interaction.user.id;

    const pages = Math.max(
        1,
        Math.ceil(replies.length / 25)
    );

    page = Math.max(0, Math.min(page, pages - 1));

    const menu = new StringSelectMenuBuilder()
        .setCustomId(`add-reply:${owner}:select:${action}`)
        .setPlaceholder(
            ar ? "اختر الرد المطلوب" : "Select a reply"
        )
        .addOptions(
            replies.slice(page * 25, page * 25 + 25)
                .map(r => ({
                    label: r.trigger.slice(0, 100),
                    value: r.id,
                    description: r.enabled
                        ? (ar ? "مفعل" : "Enabled")
                        : (ar ? "معطل" : "Disabled")
                }))
        );

    const navigation = new ActionRowBuilder()
        .addComponents(
            new ButtonBuilder()
                .setCustomId(
                    `add-reply:${owner}:page:${action}:${page - 1}`
                )
                .setEmoji(icon(E.Back))
                .setLabel(" ")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page === 0),

            new ButtonBuilder()
                .setCustomId(
                    `add-reply:${owner}:page:${action}:${page + 1}`
                )
                .setEmoji(icon(E.Next))
                .setLabel(" ")
                .setStyle(ButtonStyle.Secondary)
                .setDisabled(page >= pages - 1),

            new ButtonBuilder()
                .setCustomId(`add-reply:${owner}:back`)
                .setLabel(ar ? "رجوع" : "Back")
                .setStyle(ButtonStyle.Secondary)
        );

    return {
        embeds: [
            new EmbedBuilder()
                .setColor(COLOR)
                .setTitle(icon(E.Reply, ar ? "اختر ردًا" : "Select a Reply"))
                .setFooter({
                    text: `${page + 1}/${pages}`
                })
        ],
        components: [
            new ActionRowBuilder().addComponents(menu),
            navigation
        ]
    };
}

module.exports = {
    private: true,

    data: new SlashCommandBuilder()
        .setName("add-reply")
        .setDescription("Manage automatic replies")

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

        return ctx.reply(panel(ctx.guild, ctx.user));
    },

    async component(interaction) {
        const [, owner, action, extra, value] =
            interaction.customId.split(":");

        const guild = interaction.guild;
        const user = interaction.user;

        const ar = getLanguage({ guild, user }) === "ar";
        const t = (a, e) => ar ? a : e;

        const say = content => interaction.reply({
            content,
            flags: MessageFlags.Ephemeral
        });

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

        const replies = getReplies(guild.id);

        const refresh = () =>
            interaction.update(panel(guild, user));

        if (action === "back") {
            return refresh();
        }

        if (action === "add") {
            if (replies.length >= MAX_REPLIES) {
                return say(t(
                    icon(E.Cross, "وصلت إلى الحد الأقصى."),
                    icon(E.Cross, "Reply limit reached.")
                ));
            }

            return interaction.showModal(
                modal(owner, ar)
            );
        }

        if (action === "save") {
            if (!interaction.isModalSubmit()) return;

            const trigger = interaction.fields
                .getTextInputValue("trigger");

            const responses = [0, 1, 2]
                .map(i => interaction.fields
                    .getTextInputValue(`response${i}`)
                    .trim()
                )
                .filter(Boolean);

            const result = extra === "new"
                ? addReply(guild.id, trigger, responses)
                : updateReply(guild.id, extra, {
                    trigger,
                    responses
                });

            if (!result) {
                return say(t(
                    icon(E.Cross, "تعذر الحفظ. تحقق من البيانات وعدم تكرار الكلمة."),
                    icon(E.Cross, "Unable to save. Check for invalid or duplicate triggers.")
                ));
            }

            if (interaction.isFromMessage()) {
                return refresh();
            }

            return say(t(
                icon(E.Check, "تم حفظ الرد."),
                icon(E.Check, "Reply saved.")
            ));
        }

        if (action === "list") {
            if (!replies.length) {
                return say(t(
                    "لا توجد ردود تلقائية.",
                    "No automatic replies."
                ));
            }

            const embeds = [];

            for (let i = 0; i < replies.length; i += 15) {
                embeds.push(
                    new EmbedBuilder()
                        .setColor(COLOR)
                        .setTitle(icon(E.Reply, t(
                            "الردود التلقائية",
                            "Automatic Replies"
                        )))
                        .setDescription(
                            replies.slice(i, i + 15)
                                .map((r, j) =>
                                    `${i + j + 1}. ${r.enabled ? icon(E.Check) : icon(E.Cross)} ${r.trigger}`
                                )
                                .join("\n")
                        )
                        .setFooter({ text: "DartelX • Auto Replies" })
                );
            }

            return interaction.reply({
                embeds,
                flags: MessageFlags.Ephemeral
            });
        }

        const selectable = [
            "edit",
            "delete",
            "role",
            "channel",
            "mode",
            "toggle"
        ];

        if (selectable.includes(action)) {
            if (!replies.length) {
                return say(t(
                    "لا توجد ردود.",
                    "No replies available."
                ));
            }

            return interaction.update(
                picker(interaction, action)
            );
        }

        if (action === "page") {
            if (!replies.length) return refresh();

            return interaction.update(
                picker(interaction, extra, Number(value))
            );
        }

        if (action === "select") {
            const id = interaction.values[0];

            const reply = replies.find(r => r.id === id);

            if (!reply) {
                return say(t(
                    icon(E.Cross, "الرد غير موجود."),
                    icon(E.Cross, "Reply not found.")
                ));
            }

            if (extra === "edit") {
                return interaction.showModal(
                    modal(owner, ar, reply)
                );
            }

            if (extra === "toggle") {
                updateReply(guild.id, id, {
                    enabled: !reply.enabled
                });

                return refresh();
            }

            if (extra === "delete") {
                return interaction.update({
                    embeds: [
                        new EmbedBuilder()
                            .setColor(COLOR)
                            .setTitle(icon(E.Trash, t(
                                "تأكيد حذف الرد",
                                "Confirm Deletion"
                            )))
                            .setDescription(reply.trigger)
                            .setFooter({ text: "DartelX • Auto Replies" })
                    ],
                    components: [
                        new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId(
                                        `add-reply:${owner}:confirm:${id}`
                                    )
                                    .setLabel(t("حذف", "Delete"))
                                    .setStyle(ButtonStyle.Danger),

                                new ButtonBuilder()
                                    .setCustomId(
                                        `add-reply:${owner}:back`
                                    )
                                    .setLabel(t("إلغاء", "Cancel"))
                                    .setStyle(ButtonStyle.Secondary)
                            )
                    ]
                });
            }

            if (extra === "mode") {
                const menu = new StringSelectMenuBuilder()
                    .setCustomId(
                        `add-reply:${owner}:setmode:${id}`
                    )
                    .addOptions(
                        {
                            label: t(
                                "مطابقة كاملة",
                                "Exact Match"
                            ),
                            value: "exact",
                            default: reply.mode === "exact"
                        },
                        {
                            label: t(
                                "مطابقة جزئية",
                                "Contains"
                            ),
                            value: "contains",
                            default: reply.mode === "contains"
                        }
                    );

                return interaction.update({
                    components: [
                        new ActionRowBuilder()
                            .addComponents(menu),

                        new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId(
                                        `add-reply:${owner}:back`
                                    )
                                    .setLabel(t("رجوع", "Back"))
                                    .setStyle(ButtonStyle.Secondary)
                            )
                    ]
                });
            }

            if (extra === "role" || extra === "channel") {
                const menu = extra === "role"
                    ? new RoleSelectMenuBuilder()
                    : new ChannelSelectMenuBuilder()
                        .addChannelTypes(
                            ChannelType.GuildText,
                            ChannelType.GuildAnnouncement
                        );

                menu.setCustomId(
                    `add-reply:${owner}:restrict:${extra}:${id}`
                )
                    .setPlaceholder(t("اختر", "Select"))
                    .setMinValues(1)
                    .setMaxValues(1);

                return interaction.update({
                    components: [
                        new ActionRowBuilder()
                            .addComponents(menu),

                        new ActionRowBuilder()
                            .addComponents(
                                new ButtonBuilder()
                                    .setCustomId(
                                        `add-reply:${owner}:reset:${extra}:${id}`
                                    )
                                    .setLabel(t(
                                        "إزالة التقييد",
                                        "Remove Restriction"
                                    ))
                                    .setStyle(ButtonStyle.Secondary),

                                new ButtonBuilder()
                                    .setCustomId(
                                        `add-reply:${owner}:back`
                                    )
                                    .setLabel(t("رجوع", "Back"))
                                    .setStyle(ButtonStyle.Secondary)
                            )
                    ]
                });
            }
        }

        if (action === "confirm") {
            deleteReply(guild.id, extra);
            return refresh();
        }

        if (action === "setmode") {
            updateReply(guild.id, extra, {
                mode: interaction.values[0]
            });

            return refresh();
        }

        if (action === "restrict" || action === "reset") {
            if (!["role", "channel"].includes(extra)) return;

            const key = extra === "role"
                ? "roleId"
                : "channelId";

            updateReply(guild.id, value, {
                [key]: action === "reset"
                    ? null
                    : interaction.values[0]
            });

            return refresh();
        }
    },

    async onMessage(message) {
        if (
            !message.guild ||
            message.author.bot ||
            message.webhookId ||
            message.content.startsWith("!")
        ) return;

        const content = normalize(message.content);

        if (!content) return;

        const key = `${message.guild.id}:${message.author.id}`;
        const now = Date.now();

        if ((cooldowns.get(key) || 0) > now) return;

        const replies = getReplies(message.guild.id)
            .filter(r => {
                if (!r.enabled) return false;

                if (
                    r.channelId &&
                    r.channelId !== message.channel.id
                ) return false;

                if (
                    r.roleId &&
                    !message.member?.roles.cache.has(r.roleId)
                ) return false;

                const trigger = normalize(r.trigger);

                return r.mode === "contains"
                    ? content.includes(trigger)
                    : content === trigger;
            });

        const reply = replies.find(r => r.mode === "exact")
            || replies[0];

        if (!reply?.responses.length) return;

        cooldowns.set(key, now + 5000);

        const timer = setTimeout(() => {
            if ((cooldowns.get(key) || 0) <= Date.now()) {
                cooldowns.delete(key);
            }
        }, 5100);

        timer.unref();

        const response = reply.responses[
            Math.floor(
                Math.random() * reply.responses.length
            )
        ];

        await message.reply({
            content: response,
            allowedMentions: {
                parse: [],
                repliedUser: false
            }
        }).catch(console.error);
    }
};