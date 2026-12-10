const path = require("node:path");
const { readJson, writeJson } = require("./storage");

const directory = process.env.DATA_DIR || path.join(__dirname, "../data");
const file = path.join(directory, "settings.json");
const database = readJson(file, {});

function getSettings(guildId) { return { ...(database[guildId] || {}) }; }
function setSetting(guildId, key, value) {
    database[guildId] ??= {};
    database[guildId][key] = value;
    writeJson(file, database);
    return value;
}
module.exports = { getSettings, setSetting };
