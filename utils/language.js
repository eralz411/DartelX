const fs = require("node:fs");
const path = require("node:path");

const locales = {
  ar: require("../locales/ar.json"),
  en: require("../locales/en.json")
};

const directory = process.env.DATA_DIR ||
  path.join(__dirname, "../data");

const file = path.join(directory, "languages.json");

let database = {
  users: {},
  guilds: {}
};

if (fs.existsSync(file)) {
  try {
    const value = JSON.parse(
      fs.readFileSync(file, "utf8")
    );

    if (value && typeof value === "object")
      database = value;
  } catch (error) {
    console.error("Unable to read language data:", error);
  }

  database.users ??= {};
  database.guilds ??= {};
}

function save() {
  fs.mkdirSync(directory, { recursive: true });

  fs.writeFileSync(
    `${file}.tmp`,
    JSON.stringify(database, null, 2)
  );

  fs.renameSync(`${file}.tmp`, file);
}

function getLanguage(ctx, scope = "effective") {
  const guildId = ctx.guild.id;
  const userId = ctx.user.id;
  const key = `${guildId}:${userId}`;

  if (scope === "server") {
    return database.guilds[guildId] || "en";
  }

  if (scope === "personal") {
    return database.users[key] || null;
  }

  return database.users[key] ||
    database.guilds[guildId] ||
    "en";
}

function setLanguage(ctx, language, scope) {
  if (!locales[language]) {
    throw new Error("Invalid language");
  }

  const guildId = ctx.guild.id;
  const userId = ctx.user.id;

  if (scope === "server") {
    database.guilds[guildId] = language;
  } else {
    database.users[`${guildId}:${userId}`] = language;
  }

  save();
}

function t(ctx, key) {
  const language = getLanguage(ctx);

  return locales[language]?.[key] ||
    locales.en[key] ||
    key;
}

module.exports = {
  t,
  getLanguage,
  setLanguage
};
