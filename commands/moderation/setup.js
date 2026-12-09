const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  ChannelSelectMenuBuilder,
  RoleSelectMenuBuilder,
  ChannelType
} = require("discord.js");

const { getLanguage } = require("../../utils/language");
const {
  getSettings,
  setSetting
} = require("../../utils/settings");

const { sendPanel } = require("../../systems/tickets");

const options = [
  ["ticketPanel", "Ticket Panel", "لوحة التذاكر", "🎫"],
  ["ticketCategory", "Ticket Category", "تصنيف التذاكر", "📁"],
  ["supportRole", "Support Role", "رتبة الدعم", "🛡️"],
  ["transcriptChannel", "Transcripts", "سجل التذاكر", "📄"],
  ["welcomeChannel", "Welcome", "الترحيب", "👋"],
  ["goodbyeChannel", "Goodbye", "المغادرة", "🚪"],
  ["logChannel", "Logs", "السجلات", "📋"],
  ["suggestChannel", "Suggestions", "الاقتراحات", "💡"],
  ["publishPanel", "Publish Ticket Panel", "نشر لوحة التذاكر", "📨"]
];

function buildPanel(guild, user) {
  const ar = getLanguage({ guild, user }) === "ar";
  const settings = getSettings(guild.id);

  const embed = new EmbedBuilder()
    .setColor("#A46A4E")
    .setTitle(ar ? "إعدادات الخادم" : "Server Configuration")
    .setDescription(
      options.filter(x => x[0] !== "publishPanel")
        .map(([key, en, arabic, emoji]) => {
          const value = settings[key];

          const display = value
            ? key === "supportRole"
              ? `<@&${value}>`
              : `<#${value}>`
            : ar ? "غير محدد" : "Not configured";

          return `${emoji} **${ar ? arabic : en}**\n${display}`;
        }).join("\n\n")
    );

  const menu = new StringSelectMenuBuilder()
    .setCustomId(`setup:${user.id}:menu`)
    .setPlaceholder(ar ? "اختر الإعداد" : "Select a setting")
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
    if (!ctx.member.permissions.has(
      PermissionFlagsBits.Administrator
    )) {
      return ctx.reply("❌ Administrator only.");
    }

    return ctx.reply(buildPanel(ctx.guild, ctx.user));
  },

  async component(interaction) {
    const [, owner, action] =
      interaction.customId.split(":");

    const ar = getLanguage({
      guild: interaction.guild,
      user: interaction.user
    }) === "ar";

    const t = (a, e) => ar ? a : e;

    if (
      interaction.user.id !== owner ||
      !interaction.member.permissions.has(
        PermissionFlagsBits.Administrator
      )
    ) {
      return interaction.reply({
        content: t(
          "❌ لا تملك الصلاحية.",
          "❌ Access denied."
        ),
        flags: MessageFlags.Ephemeral
      });
    }

    if (action === "menu") {
      const key = interaction.values[0];

      if (key === "publishPanel") {
        await interaction.deferUpdate();

        const result = await sendPanel(interaction.guild);

        return interaction.followUp({
          content: result
            ? t("✅ تم نشر اللوحة.", "✅ Panel published.")
            : t("❌ تحقق من إعدادات التذاكر والصلاحيات.",
                "❌ Check ticket settings and permissions."),
          flags: MessageFlags.Ephemeral
        });
      }

      if (!options.some(x => x[0] === key)) return;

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
        .setPlaceholder(t("اختر", "Select"))
        .setMinValues(1)
        .setMaxValues(1);

      return interaction.update({
        components: [
          new ActionRowBuilder().addComponents(menu)
        ]
      });
    }

    if (!options.some(x =>
      x[0] === action && action !== "publishPanel"
    )) return;

    const value = interaction.values?.[0];

    if (!value) return;

    if (
      action === "supportRole" &&
      value === interaction.guild.id
    ) {
      return interaction.reply({
        content: t(
          "❌ اختر رتبة دعم مخصصة.",
          "❌ Select a dedicated support role."
        ),
        flags: MessageFlags.Ephemeral
      });
    }

    setSetting(interaction.guild.id, action, value);

    return interaction.update(
      buildPanel(interaction.guild, interaction.user)
    );
  }
};