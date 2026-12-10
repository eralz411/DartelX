const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const commands = [];

function load(directory) {
  for (const entry of fs.readdirSync(directory, {
    withFileTypes: true
  })) {
    const location = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      load(location);
      continue;
    }

    if (entry.name.endsWith(".js")) {
      commands.push([location, require(location)]);
    }
  }
}

load(path.join(root, "commands"));

const names = new Set();
const json = [];

for (const [location, command] of commands) {
  if (!command.data || typeof command.execute !== "function") {
    throw new Error(`Invalid command: ${location}`);
  }

  const value = command.data.toJSON();

  if (!value.name || !value.description) {
    throw new Error(`Missing command metadata: ${location}`);
  }

  if (names.has(value.name)) {
    throw new Error(`Duplicate command: ${value.name}`);
  }

  names.add(value.name);
  json.push(value);
}

function findArabicLocalizations(value, location = "root") {
  if (!value || typeof value !== "object") return [];

  return Object.entries(value).flatMap(([key, child]) => [
    ...(key === "ar" || key === "ar-SA"
      ? [`${location}.${key}`]
      : []),
    ...findArabicLocalizations(child, `${location}.${key}`)
  ]);
}

const localizationHits = json.flatMap((value, index) =>
  findArabicLocalizations(value, `commands[${index}]`)
);

if (localizationHits.length) {
  throw new Error(
    `Unsupported Arabic slash localizations: ${localizationHits.join(", ")}`
  );
}

if (names.has("music")) {
  throw new Error("Music command is still registered");
}

for (const requiredCommand of ["rank", "leaderboard"]) {
  if (!names.has(requiredCommand)) {
    throw new Error(`Missing required command: ${requiredCommand}`);
  }
}

for (const requiredFile of [
  "utils/cards.js",
  "utils/voice-levels.js",
  "systems/voice-leveling.js"
]) {
  if (!fs.existsSync(path.join(root, requiredFile))) {
    throw new Error(`Missing required leveling/card file: ${requiredFile}`);
  }
}

const ui = fs.readFileSync(
  path.join(root, "utils/ui.js"),
  "utf8"
);

if (!ui.includes('"#AFC1E2"')) {
  throw new Error("Midnight UI color is missing");
}

console.log(`Validated ${json.length} slash commands`);
console.log("Slash toJSON validation passed");
console.log("Arabic slash localization validation passed");
console.log("Music removal validation passed");
console.log("Rank, leaderboard, voice leveling and PNG modules validation passed");
console.log("Midnight UI color validation passed");
