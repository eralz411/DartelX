const {
  SlashCommandBuilder,
  PermissionFlagsBits,
  MessageFlags
} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {
  private: true,

  data: new SlashCommandBuilder()
    .setName("role")
    .setDescription("Add or remove a member role")
    .setDescriptionLocalizations({
      ar: "إضافة أو إزالة رتبة"
    })
    .setDefaultMemberPermissions(
      PermissionFlagsBits.ManageRoles
    )
    .addUserOption(o => o
      .setName("user")
      .setDescription("Member")
      .setRequired(true)
    )
    .addRoleOption(o => o
      .setName("role")
      .setDescription("Role")
      .setRequired(true)
    )
    .addStringOption(o => o
      .setName("action")
      .setDescription("Add or remove")
      .addChoices(
        { name: "Add", value: "add" },
        { name: "Remove", value: "remove" }
      )
      .setRequired(true)
    ),

  async execute(ctx) {
    const ar = getLanguage(ctx) === "ar";
    const t = (a, e) => ar ? a : e;
    const permission = PermissionFlagsBits.ManageRoles;

    if (!ctx.member.permissions.has(permission))
      return ctx.reply(t("❌ لا تملك الصلاحية.", "❌ Missing permission."));

    if (!ctx.guild.members.me.permissions.has(permission))
      return ctx.reply(t("❌ لا أملك الصلاحية.", "❌ Bot lacks permission."));

    const slash = ctx.type === "slash";

    const id = slash
      ? ctx.interaction.options.getUser("user").id
      : ctx.args[0]?.replace(/[<@!>]/g, "");

    const roleId = slash
      ? ctx.interaction.options.getRole("role").id
      : ctx.args[1]?.replace(/[<@&>]/g, "");

    const action = slash
      ? ctx.interaction.options.getString("action")
      : ctx.args[2]?.toLowerCase();

    if (
      !id || !roleId ||
      !/^\d{17,20}$/.test(id) ||
      !/^\d{17,20}$/.test(roleId) ||
      !["add", "remove"].includes(action)
    )
      return ctx.reply("!role @user @role add/remove");

    if (slash)
      await ctx.interaction.deferReply({
        flags: MessageFlags.Ephemeral
      });

    const target = await ctx.guild.members.fetch(id)
      .catch(() => null);

    const role = await ctx.guild.roles.fetch(roleId)
      .catch(() => null);

    if (!target || !role)
      return ctx.reply(t("❌ العضو أو الرتبة غير موجودة.", "❌ Member or role not found."));

    const owner = ctx.user.id === ctx.guild.ownerId;

    if (
      role.id === ctx.guild.id ||
      role.managed ||
      !role.editable ||
      !target.manageable ||
      (
        !owner &&
        (
          role.permissions.has(PermissionFlagsBits.Administrator) ||
          !ctx.member.permissions.has(role.permissions) ||
          role.comparePositionTo(ctx.member.roles.highest) >= 0 ||
          target.roles.highest.comparePositionTo(
            ctx.member.roles.highest
          ) >= 0
        )
      )
    )
      return ctx.reply(t("❌ لا يمكنك تعديل هذه الرتبة.", "❌ Cannot manage this role."));

    if (action === "add") {
      await target.roles.add(role);
    } else {
      await target.roles.remove(role);
    }

    return ctx.reply(t(
      `✅ تم تحديث رتبة ${target.user.username}.`,
      `✅ Updated roles for ${target.user.username}.`
    ));
  }
};