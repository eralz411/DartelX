const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

const moderation = [
  "ban", "unban", "kick", "timeout",
  "untimeout", "clear", "lock", "unlock",
  "slowmode", "warn", "warnings",
  "clearwarns", "role", "nickname",
  "join", "leave"
];

const systems = ["setup"];

function build(client, guild, user, category) {
  const ar = getLanguage({ guild, user }) === "ar";
  const t = (a, e) => ar ? a : e;

  const commands = client.commands.filter(cmd => {
    const name = cmd.data.name;

    if (category === "moderation")
      return moderation.includes(name);

    if (category === "systems")
      return systems.includes(name);

    return !moderation.includes(name) &&
           !systems.includes(name);
  });

  const titles = {
    general: t("الأوامر العامة", "General Commands"),
    moderation: t("الأوامر الإدارية", "Moderation Commands"),
    systems: t("أنظمة الخادم", "Server Systems")
  };

  const embed = new EmbedBuilder()
    .setColor("#A46A4E")
    .setAuthor({
      name: `${client.user.username} — Help`,
      iconURL: client.user.displayAvatarURL()
    })
    .setTitle(titles[category])
    .setDescription(
      commands.map(cmd => {
        const description = ar
          ? cmd.data.descriptionLocalizations?.ar ||
            cmd.data.description
          : cmd.data.description;

        return `**\`!${cmd.data.name}\`**\n${description}`;
      }).join("\n\n").slice(0, 4096) ||
      t("لا توجد أوامر.", "No commands available.")
    )
    .setFooter({
      text: t(
        `إجمالي الأوامر: ${client.commands.size} • Prefix: !`,
        `Total Commands: ${client.commands.size} • Prefix: !`
      )
    })
    .setTimestamp();

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`help:${user.id}`)
    .setPlaceholder(t("اختر القسم", "Select a category"))
    .addOptions(
      {
        label: t("الأوامر العامة", "General"),
        value: "general",
        emoji: "📚",
        default: category === "general"
      },
      {
        label: t("الإدارة", "Moderation"),
        value: "moderation",
        emoji: "🛡️",
        default: category === "moderation"
      },
      {
        label: t("الأنظمة", "Systems"),
        value: "systems",
        emoji: "⚙️",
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
    .setDescription("Display all bot commands")
    .setDescriptionLocalizations({
      ar: "عرض قائمة أوامر البوت"
    }),

  async execute(ctx) {
    return ctx.reply(
      build(ctx.client, ctx.guild, ctx.user, "general")
    );
  },

  async component(interaction, client) {
    const [, owner] = interaction.customId.split(":");

    if (interaction.user.id !== owner) {
      const ar = getLanguage({
        guild: interaction.guild,
        user: interaction.user
      }) === "ar";

      return interaction.reply({
        content: ar
          ? "❌ هذه القائمة ليست لك."
          : "❌ This menu is not yours.",
        flags: MessageFlags.Ephemeral
      });
    }

    const category = interaction.values[0];

    if (!["general", "moderation", "systems"].includes(category))
      return;

    return interaction.update(
      build(
        client,
        interaction.guild,
        interaction.user,
        category
      )
    );
  }
};