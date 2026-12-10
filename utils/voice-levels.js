const path = require("node:path");
const { readJson, writeJson } = require("./storage");
const { required, MAX_LEVEL } = require("./levels");

const dir = process.env.DATA_DIR || path.join(__dirname, "../data");
const file = path.join(dir, "voice-levels.json");
let database = readJson(file, {});

function emptyUser() { return { level: 0, xp: 0, minutes: 0 }; }
function getVoiceLevel(guildId, userId) {
    return database[guildId]?.[userId] || emptyUser();
}
function listVoiceLevels(guildId, limit = 10) {
    return Object.entries(database[guildId] || {})
        .map(([userId, value]) => ({ userId, ...emptyUser(), ...value }))
        .sort((a, b) => b.level - a.level || b.xp - a.xp || b.minutes - a.minutes)
        .slice(0, limit);
}
function addVoiceMinutes(guildId, userId, minutes) {
    const eligibleMinutes = Math.max(0, Math.floor(Number(minutes) || 0));
    if (eligibleMinutes < 5) return null;
    database[guildId] ??= {};
    database[guildId][userId] = { ...emptyUser(), ...(database[guildId][userId] || {}) };
    const user = database[guildId][userId];
    const oldLevel = Math.min(MAX_LEVEL, Number(user.level) || 0);
    user.minutes += eligibleMinutes;
    if (oldLevel >= MAX_LEVEL) {
        user.level = MAX_LEVEL;
        user.xp = required(MAX_LEVEL);
    } else {
        // Balanced rate: 5 XP per completed eligible five minutes.
        user.xp += Math.floor(eligibleMinutes / 5) * 5;
        while (user.xp >= required(user.level) && user.level < MAX_LEVEL) {
            user.xp -= required(user.level);
            user.level++;
        }
        if (user.level >= MAX_LEVEL) {
            user.level = MAX_LEVEL;
            user.xp = required(MAX_LEVEL);
        }
    }
    writeJson(file, database);
    return { ...user, oldLevel, leveledUp: user.level > oldLevel, awardedMinutes: eligibleMinutes };
}
module.exports = { getVoiceLevel, listVoiceLevels, addVoiceMinutes, required, MAX_LEVEL };
