const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Display a user's avatar")
    .setDescriptionLocalizations({ ar: "عرض صورة المستخدم" })
    .addUserOption(o => o
      .setName("user")
      .setDescription("Select a user")
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";

    const id = ctx.args[0]?.replace(/[<@!>]/g, "");

    const user = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user") || ctx.user
      : id
        ? await ctx.client.users.fetch(id).catch(() => null)
        : ctx.user;

    if (!user)
      return ctx.reply(ar ? "❌ المستخدم غير موجود." : "❌ User not found.");

    const url = user.displayAvatarURL({ size: 1024 });

    const embed = new EmbedBuilder()
      .setColor("#A46A4E")
      .setTitle(ar ? `صورة ${user.username}` : `${user.username}'s Avatar`)
      .setURL(url)
      .setImage(url);

    return ctx.reply({ embeds: [embed] });
  }
};