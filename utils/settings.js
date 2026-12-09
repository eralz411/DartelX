const fs = require("node:fs");
const path = require("node:path");

const directory = process.env.DATA_DIR ||
  path.join(__dirname, "../data");

const file = path.join(directory, "settings.json");

const database = fs.existsSync(file)
  ? JSON.parse(fs.readFileSync(file, "utf8"))
  : {};

function getSettings(guildId) {
  return { ...(database[guildId] || {}) };
}

function setSetting(guildId, key, value) {
  database[guildId] ??= {};
  database[guildId][key] = value;

  fs.mkdirSync(directory, { recursive: true });

  fs.writeFileSync(
    file + ".tmp",
    JSON.stringify(database, null, 2)
  );

  fs.renameSync(file + ".tmp", file);

  return value;
}

module.exports = {
  getSettings,
  setSetting
};