const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("avatar")
    .setDescription("Display a user's avatar")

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
      return ctx.reply(ar ? icon(E.Cross, "المستخدم غير موجود.") : icon(E.Cross, "User not found."));

    const url = user.displayAvatarURL({ size: 1024 });

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.Image, ar ? `صورة ${user.username}` : `${user.username}'s Avatar`))
      .setURL(url)
      .setImage(url)
      .setFooter({ text: "DartelX • Avatar" });

    return ctx.reply({ embeds: [embed] });
  }
};