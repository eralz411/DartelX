const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("banner")
    .setDescription("Display a user's banner")

    .addUserOption(o => o
      .setName("user")
      .setDescription("Select a user")
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";

    if (ctx.type === "slash")
      await ctx.interaction.deferReply();

    const id = ctx.type === "slash"
      ? ctx.interaction.options.getUser("user")?.id || ctx.user.id
      : ctx.args[0]?.replace(/[<@!>]/g, "") || ctx.user.id;

    const user = await ctx.client.users.fetch(
      id, { force: true }
    ).catch(() => null);

    if (!user)
      return ctx.reply(ar ? icon(E.Cross, "المستخدم غير موجود.") : icon(E.Cross, "User not found."));

    const banner = user.bannerURL({ size: 1024 });

    if (!banner)
      return ctx.reply(ar ? icon(E.Cross, "المستخدم لا يمتلك خلفية.") : icon(E.Cross, "This user has no banner."));

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.Image, ar ? `خلفية ${user.username}` : `${user.username}'s Banner`))
      .setURL(banner)
      .setImage(banner)
      .setFooter({ text: "DartelX • Banner" });

    return ctx.reply({ embeds: [embed] });
  }
};