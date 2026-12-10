const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const directory = process.env.DATA_DIR ||
  path.join(__dirname, "../data");

const file = path.join(directory, "warnings.json");

function load() {
  if (!fs.existsSync(file)) return {};

  try {
    const value = JSON.parse(fs.readFileSync(file, "utf8"));
    return value && typeof value === "object" ? value : {};
  } catch (error) {
    console.error("Unable to read warnings data:", error);
    return {};
  }
}

let database = load();

function save() {
  fs.mkdirSync(directory, { recursive: true });

  fs.writeFileSync(
    file + ".tmp",
    JSON.stringify(database, null, 2)
  );

  fs.renameSync(file + ".tmp", file);
}

function getWarnings(guild, user) {
  return database[`${guild}:${user}`] || [];
}

function addWarning(guild, user, moderator, reason) {
  const key = `${guild}:${user}`;

  database[key] ??= [];

  database[key].push({
    id: randomUUID(),
    moderator,
    reason,
    date: Date.now()
  });

  save();

  return database[key].length;
}

function clearWarnings(guild, user) {
  const key = `${guild}:${user}`;
  const count = getWarnings(guild, user).length;

  delete database[key];
  save();

  return count;
}

module.exports = {
  getWarnings,
  addWarning,
  clearWarnings
};
