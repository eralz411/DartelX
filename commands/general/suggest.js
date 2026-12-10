const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");
const { getSettings } = require("../../utils/settings");

const publishing = new Set();

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("suggest")
    .setDescription("Submit a suggestion")

    .addStringOption(o => o
      .setName("suggestion")
      .setDescription("Your suggestion")
      .setMaxLength(1000)
      .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;

    const settings = getSettings(ctx.guild.id);

    const channel = ctx.guild.channels.cache.get(
      settings.suggestChannel
    );

    if (!channel?.isTextBased())
      return ctx.reply(t(
        icon(E.Cross, "لم يتم إعداد روم الاقتراحات."),
        icon(E.Cross, "Suggestions channel is not configured.")
      ));

    const suggestion = (
      ctx.type === "slash"
        ? ctx.interaction.options.getString("suggestion")
        : ctx.args.join(" ")
    )?.trim();

    if (!suggestion || suggestion.length > 1000)
      return ctx.reply(t(
        icon(E.Cross, "أدخل اقتراحًا صالحًا."),
        icon(E.Cross, "Enter a valid suggestion.")
      ));

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.Suggestion, t("اقتراح جديد", "New Suggestion")))
      .setDescription(suggestion)
      .setAuthor({
        name: ctx.user.username,
        iconURL: ctx.user.displayAvatarURL()
      })
      .setFooter({ text: "DartelX • Suggestions" })
      .setTimestamp();

    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId(`suggest:${ctx.user.id}:publish`)
          .setLabel(t("نشر", "Publish"))
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId(`suggest:${ctx.user.id}:cancel`)
          .setLabel(t("إلغاء", "Cancel"))
          .setStyle(ButtonStyle.Danger)
      );

    return ctx.reply({
      embeds: [embed],
      components: [row]
    });
  },

  async component(interaction) {
    const [, owner, action] =
      interaction.customId.split(":");

    const ar = getLanguage({
      guild: interaction.guild,
      user: interaction.user
    }) === "ar";

    const t = (a, e) => ar ? a : e;

    if (interaction.user.id !== owner)
      return interaction.reply({
        content: t(
          icon(E.Cross, "هذا ليس اقتراحك."),
          icon(E.Cross, "This is not your suggestion.")
        ),
        flags: MessageFlags.Ephemeral
      });

    const id = interaction.message.id;

    if (publishing.has(id))
      return interaction.reply({
        content: t(icon(E.Refresh, "انتظر."), icon(E.Refresh, "Please wait.")),
        flags: MessageFlags.Ephemeral
      });

    if (action === "cancel")
      return interaction.update({
        content: t("تم الإلغاء.", "Cancelled."),
        embeds: [],
        components: []
      });

    if (action !== "publish") return;

    const settings = getSettings(interaction.guild.id);

    const channel = interaction.guild.channels.cache.get(
      settings.suggestChannel
    );

    if (!channel?.isTextBased())
      return interaction.reply({
        content: t(
          icon(E.Cross, "روم الاقتراحات غير متاح."),
          icon(E.Cross, "Suggestions channel unavailable.")
        ),
        flags: MessageFlags.Ephemeral
      });

    publishing.add(id);

    try {
      await interaction.deferUpdate();

      const message = await channel.send({
        embeds: [interaction.message.embeds[0]]
      });

      await interaction.editReply({
        content: t(icon(E.Check, "تم نشر اقتراحك."), icon(E.Check, "Suggestion published.")),
        embeds: [],
        components: []
      });

      await message.react("👍").catch(console.error);
      await message.react("👎").catch(console.error);

    } finally {
      publishing.delete(id);
    }
  }
};