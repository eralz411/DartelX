const { COLOR, E, icon } = require("../../utils/ui");
const {
  SlashCommandBuilder
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

const afk = new Map();

module.exports = {
  data: new SlashCommandBuilder()
    .setName("afk")
    .setDescription("Toggle AFK status")

    .addStringOption(o => o
      .setName("reason")
      .setDescription("AFK reason")
      .setMaxLength(200)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;
    const key = `${ctx.guild.id}:${ctx.user.id}`;

    if (afk.has(key)) {
      const data = afk.get(key);
      afk.delete(key);

      return ctx.reply(t(
        icon(E.Welcome, `أهلًا بعودتك! كنت غائبًا منذ <t:${data.time}:R>.`),
        icon(E.Welcome, `Welcome back! You went AFK <t:${data.time}:R>.`)
      ));
    }

    const reason = (
      ctx.type === "slash"
        ? ctx.interaction.options.getString("reason")
        : ctx.args.join(" ")
    )?.slice(0, 200) || t("دون سبب", "No reason");

    afk.set(key, {
      reason,
      time: Math.floor(Date.now() / 1000)
    });

    return ctx.reply(t(
      icon(E.AFK, `تم تفعيل وضع الغياب.\nالسبب: ${reason}`),
      icon(E.AFK, `AFK enabled.\nReason: ${reason}`)
    ));
  },

  async onMessage(message) {
    if (!message.guild || message.author.bot) return;

    const ar = getLanguage({
      guild: message.guild,
      user: message.author
    }) === "ar";

    const notices = [];

    for (const user of message.mentions.users.values()) {
      const data = afk.get(`${message.guild.id}:${user.id}`);

      if (!data) continue;

      notices.push(ar
        ? icon(E.AFK, `${user.username} غائب منذ <t:${data.time}:R>.\nالسبب: ${data.reason}`)
        : icon(E.AFK, `${user.username} is AFK since <t:${data.time}:R>.\nReason: ${data.reason}`)
      );

      if (notices.length >= 5) break;
    }

    if (notices.length) {
      await message.reply({
        content: notices.join("\n\n").slice(0, 2000),
        allowedMentions: { parse: [], repliedUser: false }
      });
    }
  }
};