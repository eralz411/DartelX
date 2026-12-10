// DartelX — Midnight UI V1

const E = require("./emojis");

const COLOR = "#AFC1E2";

function icon(value, text = "") {
  return text ? `${value} ${text}` : value;
}

module.exports = {
  COLOR,
  E,
  icon
};
