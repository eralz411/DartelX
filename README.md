# DartelX

DartelX هو بوت Discord يعمل بـ Node.js وDiscord.js مع دعم أوامر Prefix وSlash، واللغتين العربية والإنجليزية. يعتمد الإصدار الرسمي على هوية Midnight UI V1 واللون الرئيسي `#AFC1E2`.

## المتطلبات

- Node.js `>=22.12.0`
- تطبيق Discord Bot مع الصلاحيات والـ Intents المطلوبة
- متغير البيئة `DISCORD_TOKEN`
- مساحة كتابة لحفظ ملفات البيانات

## التشغيل المحلي

```bash
npm install
DISCORD_TOKEN="ضع_التوكن_هنا" npm start
```

لا تضع التوكن داخل ملفات المشروع أو Git. يمكن تحديد مسار دائم للبيانات باستخدام `DATA_DIR`:

```bash
DATA_DIR="/path/to/dartelx-data" DISCORD_TOKEN="ضع_التوكن_هنا" npm start
```

يحفظ البوت إعدادات السيرفرات واللغات والمستويات والتحذيرات والردود التلقائية داخل `DATA_DIR`. استخدم مسارًا دائمًا في الاستضافة حتى لا تضيع البيانات عند إعادة إنشاء العملية.

## الأوامر

كل أمر متاح بصيغتي Prefix وSlash عندما يسمح سياقه. يحتوي الإصدار الرسمي على 29 أمرًا بعد إزالة Music:

- عامة: `afk`, `avatar`, `banner`, `botinfo`, `help`, `lang`, `ping`, `rank`, `serverinfo`, `suggest`, `userinfo`
- إدارة: `add-reply`, `ban`, `clear`, `clearwarns`, `join`, `kick`, `leave`, `lock`, `nickname`, `role`, `setup`, `slowmode`, `timeout`, `unban`, `unlock`, `untimeout`, `warn`, `warnings`

تم حذف نظام Music واعتمادياته من الإصدار الرسمي. أوامر الانضمام والمغادرة الصوتية بقيت لأنها جزء من إدارة القناة الصوتية وليست مشغل موسيقى.

## الصلاحيات وDiscord API

تستخدم أوامر الإدارة صلاحيات Discord المناسبة مثل `BanMembers`, `KickMembers`, `ModerateMembers`, `ManageMessages`, `ManageChannels`, `ManageRoles`, `ManageNicknames` و`Administrator` حسب الوظيفة. يجب تفعيل `Guilds`, `GuildMembers`, `GuildMessages`, `MessageContent`, `GuildVoiceStates` و`GuildModeration` للبوت عند الحاجة.

يتم تسجيل تعريفات Slash عند جاهزية العميل. لا يُشغّل المشروع بدون `DISCORD_TOKEN`، ويُسجل فشل تسجيل الدخول بدل ترك وعد غير معالج.

## الأنظمة والبيانات

- **Midnight UI V1:** لون موحد وأيقونات مخصصة من `utils/emojis.js` عبر `utils/ui.js`.
- **اللغة:** `utils/language.js` يحفظ إعداد اللغة الشخصية وإعداد لغة السيرفر، مع دعم `ar` و`en`.
- **Leveling:** يضيف XP للرسائل النصية غير الفارغة مع فاصل زمني مدته دقيقة، ويمنع الرسائل المكررة المتطابقة من استغلال XP، ويحفظ البيانات بشكل ذري.
- **الحماية:** أخطاء الأوامر والتفاعلات لا توقف معالجة الأحداث الأخرى. أخطاء قراءة ملفات البيانات تُسجل ويُستخدم هيكل فارغ آمن بدل انهيار الإقلاع.
- **التذاكر والسجلات والردود التلقائية:** تبقى بياناتها في ملفات JSON داخل مسار البيانات الدائم.

## التحقق قبل التشغيل

```bash
find . -type f -name '*.js' -not -path './node_modules/*' -print0 \
  | xargs -0 -n1 node --check
node scripts/validate.js
```

إذا لم يوجد `scripts/validate.js` في نسخة قديمة، يمكن تنفيذ فحص أوامر Slash عبر تحميل ملفات `commands/` واستدعاء `data.toJSON()` لكل أمر. لا يحتاج هذا الفحص إلى تشغيل البوت أو استخدام التوكن.

## الاستضافة المجانية

لتقليل استهلاك الذاكرة والمعالج على FadeHost، لا تُشغّل أكثر من عملية للبوت، استخدم مسار بيانات دائمًا، ولا تضف خدمات أو قواعد بيانات خارجية غير مطلوبة. لا ينفذ المشروع Redeploy أو Restart تلقائيًا.
