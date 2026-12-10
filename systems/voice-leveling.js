const { Events } = require("discord.js");
const { addVoiceMinutes } = require("../utils/voice-levels");
const { getSettings } = require("../utils/settings");
const { getLanguage } = require("../utils/language");

const sessions = new Map();
let interval = null;

function key(guildId, userId) { return `${guildId}:${userId}`; }
function eligible(state) {
    const channel = state.channel;
    if (!channel || channel === state.guild.afkChannel) return false;
    const humans = channel.members?.filter(member => !member.user.bot).size || 0;
    return humans >= 2;
}
function startSession(state) {
    if (state.member?.user?.bot || !eligible(state)) return;
    sessions.set(key(state.guild.id, state.id), {
        guild: state.guild,
        userId: state.id,
        channelId: state.channelId,
        startedAt: Date.now(),
        awardedMinutes: 0
    });
}
function settle(session, now = Date.now()) {
    const minutes = Math.floor((now - session.startedAt) / 60_000);
    const pending = minutes - session.awardedMinutes;
    if (pending < 5) return null;
    const completed = Math.floor(pending / 5) * 5;
    session.awardedMinutes += completed;
    return addVoiceMinutes(session.guild.id, session.userId, completed);
}
async function announce(session, result) {
    if (!result?.leveledUp) return;
    const settings = getSettings(session.guild.id);
    const channel = settings.levelingChannel
        ? session.guild.channels.cache.get(settings.levelingChannel)
        : null;
    if (!channel?.isTextBased()) return;
    const member = session.guild.members.cache.get(session.userId);
    const ar = await getLanguage({ guild: session.guild, user: member?.user }) === "ar";
    await channel.send({
        content: ar
            ? `<@${session.userId}>، وصلت إلى مستوى الصوت ${result.level}!`
            : `<@${session.userId}>, you have reached voice level ${result.level}!`,
        allowedMentions: { users: [session.userId] }
    });
}

async function handle(oldState, newState) {
    if (newState.member?.user?.bot || oldState.member?.user?.bot) return;
    const previous = sessions.get(key(newState.guild.id, newState.id));
    const changedChannel = oldState.channelId !== newState.channelId;
    if (previous && changedChannel) {
        const result = settle(previous);
        sessions.delete(key(newState.guild.id, newState.id));
        await announce(previous, result);
    }
    if (newState.channelId && (changedChannel || !previous)) {
        for (const member of newState.channel.members.values()) {
            const state = newState.guild.voiceStates.cache.get(member.id);
            if (state) startSession(state);
        }
    }

    const affectedChannelIds = new Set([oldState.channelId, newState.channelId].filter(Boolean));
    for (const session of [...sessions.values()]) {
        if (!affectedChannelIds.has(session.channelId)) continue;
        const state = session.guild.voiceStates.cache.get(session.userId);
        if (state && state.channelId === session.channelId && eligible(state)) continue;
        const result = settle(session);
        sessions.delete(key(session.guild.id, session.userId));
        await announce(session, result);
    }
}

function start(client) {
    if (interval) return;
    for (const guild of client.guilds.cache.values()) {
        for (const state of guild.voiceStates.cache.values()) startSession(state);
    }
    interval = setInterval(async () => {
        const now = Date.now();
        for (const session of sessions.values()) {
            const state = session.guild.voiceStates.cache.get(session.userId);
            if (!state || !eligible(state)) {
                const result = settle(session, now);
                sessions.delete(key(session.guild.id, session.userId));
                await announce(session, result).catch(console.error);
                continue;
            }
            const result = settle(session, now);
            await announce(session, result).catch(console.error);
        }
    }, 60_000);
    interval.unref?.();
}

module.exports = { Events, handle, start, _sessions: sessions };
