const fs = require("node:fs");
const path = require("node:path");

const dir = process.env.DATA_DIR || path.join(__dirname, "../data");
const file = path.join(dir, "levels.json");

const MAX_LEVEL = 50;

function required(level) {
    return 100 + 35 * level;
}

function read() {
    if (!fs.existsSync(file)) return {};
    return JSON.parse(fs.readFileSync(file, "utf8"));
}

function save(data) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(file + ".tmp", JSON.stringify(data, null, 2));
    fs.renameSync(file + ".tmp", file);
}

function getLevel(guildId, userId) {
    const data = read();

    return data[guildId]?.[userId] || {
        level: 0,
        xp: 0,
        lastXP: 0
    };
}

function addXP(guildId, userId) {
    const data = read();

    data[guildId] ??= {};
    data[guildId][userId] ??= {
        level: 0,
        xp: 0,
        lastXP: 0
    };

    const user = data[guildId][userId];
    const oldLevel = user.level;
    const now = Date.now();

    if (user.level >= MAX_LEVEL) return null;
    if (now - user.lastXP < 60000) return null;

    const amount = Math.floor(Math.random() * 11) + 5;

    user.lastXP = now;
    user.xp += amount;

    while (
        user.xp >= required(user.level) &&
        user.level < MAX_LEVEL
    ) {
        user.xp -= required(user.level);
        user.level++;
    }

    if (user.level >= MAX_LEVEL) {
        user.xp = required(MAX_LEVEL);
    }

    save(data);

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
    MAX_LEVEL
};