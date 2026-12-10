const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  StringSelectMenuBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const {
  t,
  getLanguage,
  setLanguage
} = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("lang")
    .setDescription("Change bot language")

    .addBooleanOption(option =>
      option
        .setName("server")
        .setDescription("Change server language")
        .setRequired(false)
    ),

  async execute(ctx) {
    const server = ctx.type === "slash"
      ? ctx.interaction.options.getBoolean("server") === true
      : ctx.args[0]?.toLowerCase() === "server";

    if (
      server &&
      !ctx.member.permissions.has(
        PermissionFlagsBits.ManageGuild
      )
    ) {
      return ctx.reply(t(ctx, "no_permission"));
    }

    const scope = server ? "server" : "personal";

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.Language, t(ctx, "language_title")))
      .setDescription(t(ctx, "language_description"))
      .setFooter({ text: "DartelX • Language" });

    const menu = new StringSelectMenuBuilder()
      .setCustomId(`lang:${ctx.user.id}:${scope}`)
      .setPlaceholder(t(ctx, "language_placeholder"))
      .addOptions([
        {
          label: "العربية",
          value: "ar",
          emoji: "🇸🇦"
        },
        {
          label: "English",
          value: "en",
          emoji: "🇺🇸"
        }
      ]);

    return ctx.reply({
      embeds: [embed],
      components: [
        new ActionRowBuilder().addComponents(menu)
      ]
    });
  },

  async component(interaction) {
    if (!interaction.isStringSelectMenu()) return;

    const [, owner, scope] =
      interaction.customId.split(":");

    const ctx = {
      guild: interaction.guild,
      user: interaction.user
    };

    if (interaction.user.id !== owner) {
      return interaction.reply({
        content: t(ctx, "not_yours"),
        flags: MessageFlags.Ephemeral
      });
    }

    if (
      scope === "server" &&
      !interaction.memberPermissions.has(
        PermissionFlagsBits.ManageGuild
      )
    ) {
      return interaction.reply({
        content: t(ctx, "no_permission"),
        flags: MessageFlags.Ephemeral
      });
    }

    const selected = interaction.values[0];

    if (!["ar", "en"].includes(selected)) return;

    if (getLanguage(ctx, scope) === selected) {
      return interaction.reply({
        content: t(ctx, "language_same"),
        flags: MessageFlags.Ephemeral
      });
    }

    setLanguage(ctx, selected, scope);

    return interaction.update({
      embeds: [
        new EmbedBuilder()
          .setColor(COLOR)
          .setDescription(
            selected === "ar"
              ? icon(E.Check, "تم اختيار اللغة العربية.")
              : icon(E.Check, "English selected successfully.")
          )
          .setFooter({ text: "DartelX • Language" })
      ],
      components: []
    });
  }
};