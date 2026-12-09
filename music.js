const {
    SlashCommandBuilder,
    EmbedBuilder,
    ActionRowBuilder,
    ButtonBuilder,
    ButtonStyle,
    MessageFlags,
    PermissionFlagsBits
} = require("discord.js");

const {
    joinVoiceChannel,
    createAudioPlayer,
    createAudioResource,
    AudioPlayerStatus,
    VoiceConnectionStatus,
    entersState,
    NoSubscriberBehavior,
    StreamType
} = require("@discordjs/voice");

const { spawn } = require("node:child_process");
const { Readable } = require("node:stream");
const ffmpeg = require("ffmpeg-static");
const { getLanguage } = require("../../utils/language");

const sessions = new Map();

const actions = [
    "play",
    "pause",
    "resume",
    "skip",
    "stop",
    "queue",
    "loop",
    "volume",
    "nowplaying",
    "shuffle"
];

const hosts = new Set(
    (process.env.MUSIC_ALLOWED_HOSTS || "")
        .split(",")
        .map(x => x.trim().toLowerCase())
        .filter(Boolean)
);

const data = new SlashCommandBuilder()
    .setName("music")
    .setDescription("Music player");

for (const name of actions) {
    data.addSubcommand(s => {
        s.setName(name)
            .setDescription(`Music: ${name}`);

        if (name === "play") {
            s.addStringOption(o =>
                o.setName("url")
                    .setDescription("Direct HTTPS audio URL")
                    .setRequired(true)
            );
        }

        if (name === "volume") {
            s.addIntegerOption(o =>
                o.setName("value")
                    .setDescription("Volume 0-100")
                    .setMinValue(0)
                    .setMaxValue(100)
                    .setRequired(true)
            );
        }

        return s;
    });
}

function close(s) {
    sessions.delete(s.guildId);
    s.closed = true;
    s.process?.kill();
    s.player.stop(true);

    if (
        s.connection.state.status !==
        VoiceConnectionStatus.Destroyed
    ) {
        s.connection.destroy();
    }
}

function next(s, repeat = false) {
    if (s.closed) return;

    s.process?.kill();

    if (!repeat) {
        s.current = s.queue.shift();
    }

    if (!s.current) {
        close(s);
        return;
    }

    const p = spawn(ffmpeg, [
        "-nostdin",
        "-hide_banner",
        "-loglevel", "error",
        "-i", "pipe:0",
        "-t", "3600",
        "-vn",
        "-f", "s16le",
        "-ar", "48000",
        "-ac", "2",
        "pipe:1"
    ], {
        stdio: ["pipe", "pipe", "ignore"]
    });

    s.process = p;

    const resource = createAudioResource(p.stdout, {
        inputType: StreamType.Raw,
        inlineVolume: true
    });

    resource.volume.setVolume(s.volume / 100);
    s.player.play(resource);

    p.on("error", () => {
        if (s.process === p && !s.closed) {
            close(s);
        }
    });

    p.stdin.on("error", () => {});

    fetch(s.current.url, {
        redirect: "error",
        signal: AbortSignal.timeout(3600000)
    })
        .then(r => {
            if (!r.ok || !r.body) {
                throw new Error("Audio unavailable");
            }

            Readable.fromWeb(r.body)
                .on("error", () => p.kill())
                .pipe(p.stdin);
        })
        .catch(() => p.kill());
}

function panel(s, ar) {
    const embed = new EmbedBuilder()
        .setColor("#8B5CF6")
        .setTitle(ar ? "مشغل الموسيقى" : "Music Player")
        .setDescription(s?.current?.name || "—")
        .addFields(
            {
                name: ar ? "مستوى الصوت" : "Volume",
                value: `${s?.volume ?? 50}%`,
                inline: true
            },
            {
                name: ar ? "التكرار" : "Loop",
                value: s?.loop ? "On" : "Off",
                inline: true
            },
            {
                name: ar ? "قائمة الانتظار" : "Queue",
                value: String(s?.queue.length ?? 0),
                inline: true
            }
        )
        .setFooter({
            text: "DartelX • Music System"
        });

    const controls = [
        ["pause", "⏸️"],
        ["resume", "▶️"],
        ["skip", "⏭️"],
        ["loop", "🔁"],
        ["stop", "⏹️"]
    ];

    const row = new ActionRowBuilder()
        .addComponents(
            ...controls.map(([action, emoji]) =>
                new ButtonBuilder()
                    .setCustomId(`music:${action}`)
                    .setEmoji(emoji)
                    .setStyle(
                        action === "stop"
                            ? ButtonStyle.Danger
                            : ButtonStyle.Secondary
                    )
            )
        );

    return {
        embeds: [embed],
        components: [row]
    };
}

async function run(ctx, action, arg) {
    const ar = (await getLanguage(ctx)) === "ar";

    const say = (a, b) =>
        ctx.reply({ content: ar ? a : b });

    let s = sessions.get(ctx.guild.id);
    const voice = ctx.member.voice?.channel;

    if (!actions.includes(action)) {
        return say(
            "استخدم !help لعرض أوامر الموسيقى.",
            "Use !help to view music commands."
        );
    }

    if (!voice || (s && s.channelId !== voice.id)) {
        return say(
            "ادخل نفس الروم الصوتي أولًا.",
            "Join the same voice channel first."
        );
    }

    if (action === "play") {
        let url;

        try {
            url = new URL(arg);

            if (
                url.protocol !== "https:" ||
                url.username ||
                url.password ||
                url.port ||
                !hosts.has(url.hostname.toLowerCase())
            ) {
                throw new Error();
            }
        } catch {
            return say(
                "استخدم رابط صوت مباشر من مصدر معتمد.",
                "Use an approved direct HTTPS audio URL."
            );
        }

        if (!ffmpeg) {
            return say(
                "FFmpeg غير متاح.",
                "FFmpeg unavailable."
            );
        }

        if (s && s.queue.length >= 30) {
            return say(
                "قائمة الانتظار ممتلئة.",
                "Queue is full."
            );
        }

        const item = {
            url: url.href,
            name: url.pathname.split("/").pop()
                ?.slice(0, 150) || "Audio"
        };

        if (s) {
            s.queue.push(item);

            return say(
                "تمت الإضافة إلى قائمة الانتظار.",
                "Added to the queue."
            );
        }

        const me = ctx.guild.members.me;

        if (!voice.permissionsFor(me)?.has([
            PermissionFlagsBits.Connect,
            PermissionFlagsBits.Speak
        ])) {
            return say(
                "البوت يحتاج صلاحية الاتصال والتحدث.",
                "Bot needs Connect and Speak permissions."
            );
        }

        const connection = joinVoiceChannel({
            channelId: voice.id,
            guildId: ctx.guild.id,
            adapterCreator: ctx.guild.voiceAdapterCreator,
            selfDeaf: true
        });

        const player = createAudioPlayer({
            behaviors: {
                noSubscriber: NoSubscriberBehavior.Pause
            }
        });

        s = {
            guildId: ctx.guild.id,
            channelId: voice.id,
            connection,
            player,
            queue: [item],
            volume: 50,
            loop: false,
            closed: false
        };

        sessions.set(s.guildId, s);
        connection.subscribe(player);

        player.on(AudioPlayerStatus.Idle, () => {
            if (!s.closed) {
                next(s, s.loop && !s.skip);
            }

            s.skip = false;
        });

        player.on("error", () => {
            if (!s.closed) close(s);
        });

        connection.on(
            VoiceConnectionStatus.Disconnected,
            () => {
                if (!s.closed) close(s);
            }
        );

        try {
            await entersState(
                connection,
                VoiceConnectionStatus.Ready,
                15000
            );

            next(s);

            return ctx.reply(panel(s, ar));
        } catch {
            close(s);

            return say(
                "تعذر الاتصال بالروم الصوتي.",
                "Voice connection failed."
            );
        }
    }

    if (!s) {
        return say(
            "لا يوجد تشغيل حالي.",
            "Nothing is playing."
        );
    }

    switch (action) {
        case "pause":
            s.player.pause();
            break;

        case "resume":
            s.player.unpause();
            break;

        case "skip":
            s.skip = true;
            s.player.stop(true);
            break;

        case "stop":
            close(s);

            return say(
                "تم إيقاف التشغيل.",
                "Playback stopped."
            );

        case "loop":
            s.loop = !s.loop;
            break;

        case "volume": {
            const n = Number(arg);

            if (
                arg == null ||
                arg === "" ||
                !Number.isInteger(n) ||
                n < 0 ||
                n > 100
            ) {
                return say(
                    "اختر رقمًا من 0 إلى 100.",
                    "Choose a number from 0 to 100."
                );
            }

            s.volume = n;

            s.player.state.resource?.volume
                ?.setVolume(n / 100);

            break;
        }

        case "shuffle":
            for (let i = s.queue.length - 1; i > 0; i--) {
                const j = Math.floor(
                    Math.random() * (i + 1)
                );

                [s.queue[i], s.queue[j]] =
                    [s.queue[j], s.queue[i]];
            }
            break;

        case "queue": {
            const list = s.queue
                .map((x, i) => `${i + 1}. ${x.name}`)
                .join("\n")
                .slice(0, 1900);

            return say(
                list || "قائمة الانتظار فارغة.",
                list || "Queue is empty."
            );
        }
    }

    if (s.closed) {
        return say(
            "انتهت قائمة الانتظار.",
            "Queue ended."
        );
    }

    return ctx.reply(panel(s, ar));
}

module.exports = {
    data,

    private: false,

    async execute(ctx) {
        const slash = ctx.type === "slash";

        const action = slash
            ? ctx.interaction.options.getSubcommand()
            : ctx.args[0]?.toLowerCase();

        const arg = slash
            ? (
                action === "play"
                    ? ctx.interaction.options.getString("url")
                    : action === "volume"
                        ? ctx.interaction.options.getInteger("value")
                        : null
            )
            : ctx.args.slice(1).join(" ");

        if (slash && action === "play") {
            await ctx.interaction.deferReply();
        }

        return run(ctx, action, arg);
    },

    async component(interaction) {
        await interaction.deferReply({
            flags: MessageFlags.Ephemeral
        });

        return run({
            guild: interaction.guild,
            member: interaction.member,
            user: interaction.user,
            reply: payload => interaction.editReply(payload)
        }, interaction.customId.split(":")[1]);
    }
};