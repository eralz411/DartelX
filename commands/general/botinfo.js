const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder,
  EmbedBuilder,
  version
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  data: new SlashCommandBuilder()
    .setName("botinfo")
    .setDescription("Display bot information")
    ,

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;
    const client = ctx.client;

    const started = Math.floor(
      (Date.now() - client.uptime) / 1000
    );

    const embed = new EmbedBuilder()
      .setColor(COLOR)
      .setTitle(icon(E.Bot, client.user.username))
      .setThumbnail(client.user.displayAvatarURL())
      .addFields(
        {
          name: t("الخوادم", "Servers"),
          value: String(client.guilds.cache.size),
          inline: true
        },
        {
          name: t("الأوامر", "Commands"),
          value: String(client.commands.size),
          inline: true
        },
        {
          name: "Ping",
          value: `${client.ws.ping}ms`,
          inline: true
        },
        {
          name: "Node.js",
          value: process.version,
          inline: true
        },
        {
          name: "Discord.js",
          value: version,
          inline: true
        },
        {
          name: t("مدة التشغيل", "Online Since"),
          value: `<t:${started}:R>`
        }
      )
      .setFooter({ text: "DartelX • Bot Info" })
      .setTimestamp();

    return ctx.reply({ embeds: [embed] });
  }
};