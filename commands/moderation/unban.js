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

    .setDescriptionLocalizations({

      ar: "إلغاء حظر مستخدم"

    })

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

        "❌ لا تملك الصلاحية المطلوبة.",

        "❌ You lack ban permissions."

      ));

    }

    if (!ctx.guild.members.me.permissions.has(

      PermissionFlagsBits.BanMembers

    )) {

      return ctx.reply(msg(

        "❌ لا أملك الصلاحية المطلوبة.",

        "❌ I lack ban permissions."

      ));

    }

    const id = ctx.type === "slash"

      ? ctx.interaction.options.getString("id")

      : ctx.args[0];

    if (!id || !/^\d{17,20}$/.test(id)) {

      return ctx.reply(msg(

        "❌ يرجى إدخال معرف مستخدم صالح.",

        "❌ Please enter a valid user ID."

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

        `✅ تم إلغاء حظر ${ban.user.username}.`,

        `✅ Successfully unbanned ${ban.user.username}.`

      ));

    } catch (error) {

      if (error.code === 10026) {

        return ctx.reply(msg(

          "❌ هذا المستخدم غير محظور.",

          "❌ This user is not banned."

        ));

      }

      console.error(error);

      return ctx.reply(msg(

        "❌ تعذر إلغاء الحظر.",

        "❌ Failed to unban the user."

      ));

    }

  }

};