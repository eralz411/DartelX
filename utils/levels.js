const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const dir = process.env.DATA_DIR || path.join(__dirname, "../data");
const file = path.join(dir, "levels.json");

const MAX_LEVEL = 50;
const XP_COOLDOWN_MS = 60000;
const MIN_MESSAGE_LENGTH = 3;

function required(level) {
    return 100 + 35 * level;
}

function load() {
    if (!fs.existsSync(file)) return {};

    try {
        const value = JSON.parse(fs.readFileSync(file, "utf8"));
        return value && typeof value === "object" ? value : {};
    } catch (error) {
        console.error("Unable to read levels data:", error);
        return {};
    }
}

let database = load();

function save() {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file + ".tmp", JSON.stringify(database, null, 2));
    fs.renameSync(file + ".tmp", file);
}

function getLevel(guildId, userId) {
    return database[guildId]?.[userId] || {
        level: 0,
        xp: 0,
        lastXP: 0,
        lastMessageHash: null
    };
}

function addXP(guildId, userId, content = "") {
    const normalized = String(content).trim().toLowerCase();

    if (normalized.length < MIN_MESSAGE_LENGTH) return null;

    database[guildId] ??= {};
    database[guildId][userId] ??= {
        level: 0,
        xp: 0,
        lastXP: 0,
        lastMessageHash: null
    };

    const user = database[guildId][userId];
    const oldLevel = Number(user.level) || 0;
    const now = Date.now();
    const hash = crypto.createHash("sha256")
        .update(normalized)
        .digest("hex");

    if (oldLevel >= MAX_LEVEL) return null;
    if (now - (Number(user.lastXP) || 0) < XP_COOLDOWN_MS) return null;
    if (user.lastMessageHash === hash) return null;

    const amount = Math.floor(Math.random() * 11) + 5;

    user.lastXP = now;
    user.lastMessageHash = hash;
    user.xp = Math.max(0, Number(user.xp) || 0) + amount;

    while (
        user.xp >= required(user.level) &&
        user.level < MAX_LEVEL
    ) {
        user.xp -= required(user.level);
        user.level++;
    }

    if (user.level >= MAX_LEVEL) {
        user.level = MAX_LEVEL;
        user.xp = required(MAX_LEVEL);
    }

    save();

    return {
        ...user,
        amount,
        leveledUp: user.level > oldLevel
    };
}

module.exports = {
    getLevel,
    addXP,
    required,
    MAX_LEVEL,
    XP_COOLDOWN_MS
};
