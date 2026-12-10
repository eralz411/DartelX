const fs = require("node:fs");
const path = require("node:path");

const directory = process.env.DATA_DIR ||
  path.join(__dirname, "../data");

const file = path.join(directory, "settings.json");

function load() {
  if (!fs.existsSync(file)) return {};

  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    return value && typeof value === "object" ? value : {};
  } catch (error) {
    console.error("Unable to read settings data:", error);
    return {};
  }
}

const database = load();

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
