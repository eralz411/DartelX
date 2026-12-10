const { COLOR, E, icon } = require("../utils/ui");
const {
  EmbedBuilder,
  Events,
  AuditLogEvent
} = require("discord.js");

const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

async function send(guild, arTitle, enTitle, description) {
  const settings = getSettings(guild.id);

  const channel = guild.channels.cache.get(
    settings.logChannel
  );

  if (!channel?.isTextBased()) return;

  const ar = getLanguage({
    guild,
    user: guild.client.user
  }) === "ar";

  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(icon(E.Logs, ar ? arTitle : enTitle))
    .setDescription(description.slice(0, 4000))
    .setFooter({ text: "DartelX • Audit Log" })
    .setTimestamp();

  await channel.send({
    embeds: [embed],
    allowedMentions: { parse: [] }
  }).catch(console.error);
}

function register(client) {
  client.on(Events.GuildMemberAdd, member => {
    send(
      member.guild,
      "انضمام عضو",
      "Member Joined",
      `<@${member.id}>\nID: ${member.id}`
    ).catch(console.error);
  });

  client.on(Events.GuildMemberRemove, member => {
    send(
      member.guild,
      "مغادرة عضو",
      "Member Left",
      `${member.user.username}\nID: ${member.id}`
    ).catch(console.error);
  });

  client.on(Events.GuildBanAdd, ban => {
    send(
      ban.guild,
      "حظر عضو",
      "Member Banned",
      `${ban.user.username}\nID: ${ban.user.id}`
    ).catch(console.error);
  });

  client.on(Events.GuildBanRemove, ban => {
    send(
      ban.guild,
      "إلغاء حظر عضو",
      "Member Unbanned",
      `${ban.user.username}\nID: ${ban.user.id}`
    ).catch(console.error);
  });

  client.on(
    Events.GuildAuditLogEntryCreate,
    (entry, guild) => {
      if (entry.action !== AuditLogEvent.MemberKick)
        return;

      send(
        guild,
        "طرد عضو",
        "Member Kicked",
        `Member: <@${entry.targetId}>\n` +
        `Moderator: <@${entry.executorId}>\n` +
        `Reason: ${entry.reason || "—"}`
      ).catch(console.error);
    }
  );

  client.on(Events.GuildMemberUpdate, (old, member) => {
    const previous =
      old.communicationDisabledUntilTimestamp || 0;

    const current =
      member.communicationDisabledUntilTimestamp || 0;

    if (previous === current) return;

    const active = current > Date.now();

    send(
      member.guild,
      active ? "إسكات عضو" : "إلغاء إسكات عضو",
      active ? "Member Timed Out" : "Timeout Removed",
      `<@${member.id}>` +
      (active
        ? `\nUntil: <t:${Math.floor(current / 1000)}:F>`
        : "")
    ).catch(console.error);
  });

  client.on(Events.MessageDelete, message => {
    if (!message.guild || message.author?.bot) return;

    send(
      message.guild,
      "حذف رسالة",
      "Message Deleted",
      `Author: ${message.author?.username || "Unknown"}\n` +
      `Channel: <#${message.channelId}>\n\n` +
      `${message.content || "Unavailable"}`
    ).catch(console.error);
  });

  client.on(Events.MessageUpdate, (old, message) => {
    if (!message.guild ||
        message.author?.bot ||
        old.content === message.content ||
        !message.content) return;

    send(
      message.guild,
      "تعديل رسالة",
      "Message Edited",
      `Author: ${message.author?.username || "Unknown"}\n` +
      `Channel: <#${message.channelId}>\n\n` +
      `Before:\n${(old.content || "Unavailable").slice(0, 1500)}\n\n` +
      `After:\n${message.content.slice(0, 1500)}`
    ).catch(console.error);
  });
}

module.exports = { register };