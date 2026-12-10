const { COLOR, E, icon } = require("../../utils/ui");
const {

  SlashCommandBuilder,

  PermissionFlagsBits,

  MessageFlags

} = require("discord.js");

const { getLanguage } = require("../../utils/language");

module.exports = {

  private: true,

  data: new SlashCommandBuilder()

    .setName("unban")

    .setDescription("Unban a user")



    .setDefaultMemberPermissions(

      PermissionFlagsBits.BanMembers

    )

    .addStringOption(option =>

      option

        .setName("id")

        .setDescription("Banned user ID")

        .setRequired(true)

    ),

  async execute(ctx) {

    const ar = getLanguage(ctx) === "ar";

    const msg = (arabic, english) =>

      ar ? arabic : english;

    if (!ctx.member.permissions.has(

      PermissionFlagsBits.BanMembers

    )) {

      return ctx.reply(msg(

        icon(E.Cross, "لا تملك الصلاحية المطلوبة."),

        icon(E.Cross, "You lack ban permissions.")

      ));

    }

    if (!ctx.guild.members.me.permissions.has(

      PermissionFlagsBits.BanMembers

    )) {

      return ctx.reply(msg(

        icon(E.Cross, "لا أملك الصلاحية المطلوبة."),

        icon(E.Cross, "I lack ban permissions.")

      ));

    }

    const id = ctx.type === "slash"

      ? ctx.interaction.options.getString("id")

      : ctx.args[0];

    if (!id || !/^\d{17,20}$/.test(id)) {

      return ctx.reply(msg(

        icon(E.Cross, "يرجى إدخال معرف مستخدم صالح."),

        icon(E.Cross, "Please enter a valid user ID.")

      ));

    }

    if (ctx.type === "slash") {

      await ctx.interaction.deferReply({

        flags: MessageFlags.Ephemeral

      });

    }

    try {

      const ban = await ctx.guild.bans.fetch(id);

      await ctx.guild.members.unban(

        id,

        `Moderator: ${ctx.user.id}`

      );

      return ctx.reply(msg(

        icon(E.Check, `تم إلغاء حظر ${ban.user.username}.`),

        icon(E.Check, `Successfully unbanned ${ban.user.username}.`)

      ));

    } catch (error) {

      if (error.code === 10026) {

        return ctx.reply(msg(

          icon(E.Cross, "هذا المستخدم غير محظور."),

          icon(E.Cross, "This user is not banned.")

        ));

      }

      console.error(error);

      return ctx.reply(msg(

        icon(E.Cross, "تعذر إلغاء الحظر."),

        icon(E.Cross, "Failed to unban the user.")

      ));

    }

  }

};