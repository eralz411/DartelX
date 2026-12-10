const fs = require("node:fs");
const path = require("node:path");

function readJson(file, fallback) {
  const candidates = [file, `${file}.bak`];

  for (const candidate of candidates) {
    if (!fs.existsSync(candidate)) continue;

    try {
      const value = JSON.parse(fs.readFileSync(candidate, "utf8"));
      if (value && typeof value === "object") {
        if (candidate !== file) {
          fs.copyFileSync(candidate, file);
        }
        return value;
      }
    } catch (error) {
      console.error(`Unable to read JSON data from ${candidate}:`, error);
    }
  }

  return fallback;
}

function writeJson(file, value) {
  const directory = path.dirname(file);
  fs.mkdirSync(directory, { recursive: true });

  if (fs.existsSync(file)) {
    try {
      JSON.parse(fs.readFileSync(file, "utf8"));
      fs.copyFileSync(file, `${file}.bak`);
    } catch (error) {
      console.error(`Refusing to back up corrupt JSON file ${file}:`, error.message);
      if (!fs.existsSync(`${file}.bak`)) {
        throw new Error(`Cannot safely write over corrupt JSON without a backup: ${file}`);
      }
    }
  }

  const temporary = `${file}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(value, null, 2));
  fs.renameSync(temporary, file);
}

module.exports = {
  readJson,
  writeJson
};
