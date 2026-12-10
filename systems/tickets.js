const { COLOR, E, icon } = require("../utils/ui");
const {
  ChannelType,
  PermissionFlagsBits,
  MessageFlags,
  EmbedBuilder,
  ActionRowBuilder,
  ButtonBuilder,
  ButtonStyle,
  AttachmentBuilder
} = require("discord.js");

const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

const busy = new Set();

async function sendPanel(guild) {
  const settings = getSettings(guild.id);

  const channel = guild.channels.cache.get(
    settings.ticketPanel
  );

  const category = guild.channels.cache.get(
    settings.ticketCategory
  );

  const role = guild.roles.cache.get(
    settings.supportRole
  );

  if (!channel?.isTextBased() ||
      category?.type !== ChannelType.GuildCategory ||
      !role || role.id === guild.id) return false;

  const ar = getLanguage({
    guild,
    user: guild.client.user
  }) === "ar";

  const embed = new EmbedBuilder()
    .setColor(COLOR)
    .setTitle(icon(E.Ticket, ar ? "مركز الدعم" : "Support Center"))
    .setDescription(ar
      ? "اضغط الزر أدناه لإنشاء تذكرة دعم."
      : "Click the button below to create a support ticket.")
    .setFooter({ text: "DartelX • Ticket System" });

  const row = new ActionRowBuilder()
    .addComponents(
      new ButtonBuilder()
        .setCustomId("ticket:open")
        .setLabel(ar ? "فتح تذكرة" : "Open Ticket")
        .setEmoji(icon(E.Ticket))
        .setStyle(ButtonStyle.Secondary)
    );

  try {
    await channel.send({
      embeds: [embed],
      components: [row]
    });

    return true;
  } catch (error) {
    console.error(error);
    return false;
  }
}

async function handle(interaction) {
  const guild = interaction.guild;
  const user = interaction.user;
  const settings = getSettings(guild.id);

  const ar = getLanguage({ guild, user }) === "ar";
  const t = (a, e) => ar ? a : e;

  const [, action] = interaction.customId.split(":");

  const staff =
    interaction.member.permissions.has(
      PermissionFlagsBits.Administrator
    ) ||
    interaction.member.roles.cache.has(
      settings.supportRole
    );

  const reply = content => interaction.reply({
    content,
    flags: MessageFlags.Ephemeral
  });

  if (action === "open") {
    const key = `${guild.id}:${user.id}`;

    if (busy.has(key))
      return reply(t(
        icon(E.Refresh, "يتم إنشاء تذكرتك."),
        icon(E.Refresh, "Creating your ticket.")
      ));

    busy.add(key);

    try {
      await interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

      const existing = guild.channels.cache.find(c =>
        c.topic?.startsWith(`ticket:${user.id}:`)
      );

      if (existing)
        return interaction.editReply(
          t(icon(E.Cross, "لديك تذكرة بالفعل."), icon(E.Cross, "You already have a ticket.")) +
          ` <#${existing.id}>`
        );

      const category = guild.channels.cache.get(
        settings.ticketCategory
      );

      const role = guild.roles.cache.get(
        settings.supportRole
      );

      if (category?.type !== ChannelType.GuildCategory ||
          !role || role.id === guild.id)
        return interaction.editReply(t(
          icon(E.Cross, "النظام غير مجهز."),
          icon(E.Cross, "Ticket system is not configured.")
        ));

      const channel = await guild.channels.create({
        name: `ticket-${user.id}`,
        type: ChannelType.GuildText,
        parent: category.id,
        topic: `ticket:${user.id}:unclaimed`,
        permissionOverwrites: [
          {
            id: guild.id,
            deny: [PermissionFlagsBits.ViewChannel]
          },
          {
            id: user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          },
          {
            id: role.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory
            ]
          },
          {
            id: guild.client.user.id,
            allow: [
              PermissionFlagsBits.ViewChannel,
              PermissionFlagsBits.SendMessages,
              PermissionFlagsBits.ReadMessageHistory,
              PermissionFlagsBits.ManageChannels
            ]
          }
        ]
      });

      const embed = new EmbedBuilder()
        .setColor(COLOR)
        .setTitle(icon(E.Ticket, t("تذكرة الدعم", "Support Ticket")))
        .setDescription(t(
          "اشرح مشكلتك وسيقوم فريق الدعم بمساعدتك.",
          "Describe your issue and our support team will assist you."
        ))
        .setFooter({ text: "DartelX • Ticket System" });

      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId("ticket:claim")
            .setLabel(t("استلام", "Claim"))
            .setStyle(ButtonStyle.Success),
          new ButtonBuilder()
            .setCustomId("ticket:close")
            .setLabel(t("إغلاق", "Close"))
            .setStyle(ButtonStyle.Danger)
        );

      await channel.send({
        content: `<@${user.id}>`,
        embeds: [embed],
        components: [row],
        allowedMentions: { users: [user.id] }
      });

      return interaction.editReply(
        t(icon(E.Check, "تم إنشاء التذكرة:"), icon(E.Check, "Ticket created:")) +
        ` <#${channel.id}>`
      );

    } finally {
      busy.delete(key);
    }
  }

  const channel = interaction.channel;
  const topic = channel.topic || "";

  if (!topic.startsWith("ticket:")) return;

  const [, owner, claimed] = topic.split(":");

  if (action === "claim") {
    if (!staff)
      return reply(t(icon(E.Cross, "للدعم فقط."), icon(E.Cross, "Support staff only.")));

    if (claimed !== "unclaimed")
      return reply(t(
        icon(E.Cross, "التذكرة مستلمة بالفعل."),
        icon(E.Cross, "Ticket already claimed.")
      ));

    if (busy.has(channel.id))
      return reply(t(icon(E.Refresh, "انتظر قليلًا."), icon(E.Refresh, "Please wait.")));

    busy.add(channel.id);

    try {
      await interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

      await channel.setTopic(
        `ticket:${owner}:${user.id}`
      );

      await channel.send(t(
        icon(E.Check, `استلم التذكرة <@${user.id}>.`),
        icon(E.Check, `Ticket claimed by <@${user.id}>.`)
      ));

      return interaction.editReply(
        t("تم الاستلام.", "Ticket claimed.")
      );
    } finally {
      busy.delete(channel.id);
    }
  }

  if (action === "close") {
    if (!staff && user.id !== owner)
      return reply(t(
        icon(E.Cross, "لا تملك الصلاحية."),
        icon(E.Cross, "Access denied.")
      ));

    if (busy.has(channel.id))
      return reply(t(icon(E.Refresh, "انتظر قليلًا."), icon(E.Refresh, "Please wait.")));

    busy.add(channel.id);

    try {
      await interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

      const transcript = guild.channels.cache.get(
        settings.transcriptChannel
      );

      if (!transcript?.isTextBased() ||
          transcript.id === channel.id)
        return interaction.editReply(t(
          icon(E.Cross, "يجب إعداد روم سجل التذاكر أولًا."),
          icon(E.Cross, "Configure a transcript channel first.")
        ));

      let messages = [];
      let before;

      while (messages.length < 1000) {
        const batch = await channel.messages.fetch({
          limit: 100,
          ...(before ? { before } : {})
        });

        if (!batch.size) break;

        messages.push(...batch.values());
        before = batch.last().id;

        if (batch.size < 100) break;
      }

      messages.sort((a, b) =>
        a.createdTimestamp - b.createdTimestamp
      );

      const text = messages.map(m =>
        `[${m.createdAt.toISOString()}] ` +
        `${m.author.tag}: ${m.content}\n` +
        [...m.attachments.values()]
          .map(a => a.url).join("\n")
      ).join("\n");

      const attachment = new AttachmentBuilder(
        Buffer.from(text || "Empty ticket", "utf8"),
        { name: `ticket-${channel.id}.txt` }
      );

      await transcript.send({
        content: `Ticket: ${channel.name}\nOwner: ${owner}\nClosed by: ${user.id}`,
        files: [attachment]
      });

      await interaction.editReply(t(
        icon(E.Check, "تم حفظ السجل وإغلاق التذكرة."),
        icon(E.Check, "Transcript saved. Closing ticket.")
      ));

      await channel.delete("Ticket closed");

    } finally {
      busy.delete(channel.id);
    }
  }
}

module.exports = { sendPanel, handle };