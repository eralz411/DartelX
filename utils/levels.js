const path = require("node:path");
const crypto = require("node:crypto");
const { readJson, writeJson } = require("./storage");

const dir = process.env.DATA_DIR || path.join(__dirname, "../data");
const file = path.join(dir, "levels.json");
const MAX_LEVEL = 50;
const XP_COOLDOWN_MS = 15_000;

function required(level) { return 100 + 35 * level; }
function emptyUser() {
    return { level: 0, xp: 0, lastXP: 0, lastMessageHash: null, recentMessages: [] };
}

let database = readJson(file, {});

function getLevel(guildId, userId) {
    return database[guildId]?.[userId] || emptyUser();
}

function xpForLength(length) {
    if (length < 5) return 0;
    if (length < 20) return Math.floor(Math.random() * 3) + 2;
    if (length < 50) return Math.floor(Math.random() * 4) + 5;
    if (length < 100) return Math.floor(Math.random() * 4) + 9;
    if (length < 200) return Math.floor(Math.random() * 4) + 13;
    return Math.floor(Math.random() * 4) + 17;
}

function cleanContent(content) {
    return String(content)
        .replace(/https?:\/\/\S+/gi, " ")
        .replace(/<a?:[^:>]+:\d+>/g, " ")
        .replace(/<@!?\d+>|<@&\d+>|<#\d+>/g, " ")
        .replace(/@everyone|@here/g, " ")
        .replace(/\s+/g, " ").trim().toLowerCase();
}

function similarity(a, b) {
    const left = new Set(a.split(/\s+/).filter(Boolean));
    const right = new Set(b.split(/\s+/).filter(Boolean));
    if (!left.size || !right.size) return 0;
    let common = 0;
    for (const token of left) if (right.has(token)) common++;
    return common / Math.max(left.size, right.size);
}

function listLevels(guildId, limit = 10) {
    return Object.entries(database[guildId] || {})
        .map(([userId, value]) => ({ userId, ...emptyUser(), ...value }))
        .sort((a, b) => b.level - a.level || b.xp - a.xp)
        .slice(0, limit);
}

function addXP(guildId, userId, content = "") {
    const normalized = cleanContent(content);
    if (normalized.length < 5) return null;
    database[guildId] ??= {};
    database[guildId][userId] = { ...emptyUser(), ...(database[guildId][userId] || {}) };
    const user = database[guildId][userId];
    const oldLevel = Math.min(MAX_LEVEL, Math.max(0, Number(user.level) || 0));
    const now = Date.now();
    const hash = crypto.createHash("sha256").update(normalized).digest("hex");
    const recent = Array.isArray(user.recentMessages) ? user.recentMessages : [];

    if (oldLevel >= MAX_LEVEL || now - (Number(user.lastXP) || 0) < XP_COOLDOWN_MS) return null;
    if (user.lastMessageHash === hash) return null;
    if (recent.some(item => now - item.at < 15 * 60_000 &&
        (item.hash === hash || similarity(item.text, normalized) >= 0.85))) return null;

    const amount = xpForLength(normalized.length);
    if (!amount) return null;
    user.lastXP = now;
    user.lastMessageHash = hash;
    user.recentMessages = [...recent.filter(item => now - item.at < 15 * 60_000),
        { hash, text: normalized, at: now }].slice(-5);
    user.xp = Math.max(0, Number(user.xp) || 0) + amount;

    while (user.xp >= required(user.level) && user.level < MAX_LEVEL) {
        user.xp -= required(user.level);
        user.level++;
    }
    if (user.level >= MAX_LEVEL) {
        user.level = MAX_LEVEL;
        user.xp = required(MAX_LEVEL);
    }
    writeJson(file, database);
    return { ...user, amount, leveledUp: user.level > oldLevel };
}

module.exports = { getLevel, addXP, listLevels, required, xpForLength, cleanContent, MAX_LEVEL, XP_COOLDOWN_MS };
