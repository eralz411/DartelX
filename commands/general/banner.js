const {
  SlashCommandBuilder,
  EmbedBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("banner")
    .setDescription("Display a user's banner")
    .setDescriptionLocalizations({ ar: "عرض خلفية المستخدم" })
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
      return ctx.reply(ar ? "❌ المستخدم غير موجود." : "❌ User not found.");

    const banner = user.bannerURL({ size: 1024 });

    if (!banner)
      return ctx.reply(ar ? "❌ المستخدم لا يمتلك خلفية." : "❌ This user has no banner.");

    const embed = new EmbedBuilder()
      .setColor("#A46A4E")
      .setTitle(ar ? `خلفية ${user.username}` : `${user.username}'s Banner`)
      .setURL(banner)
      .setImage(banner);

    return ctx.reply({ embeds: [embed] });
  }
};