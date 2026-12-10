const sharp = require("sharp");

const COLORS = {
    primary: "#AFC1E2",
    gradientStart: "#25334F",
    secondary: "#162238",
    dark: "#0A101E",
    text: "#FFFFFF",
    muted: "#9CAEC9"
};

function escape(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&apos;"
    }[char]));
}
function shortName(value, max = 10) {
    const chars = Array.from(String(value || "User"));
    return chars.length > max ? `${chars.slice(0, max).join("")}...` : chars.join("");
}
async function avatarData(member) {
    try {
        const url = member.user.displayAvatarURL({ extension: "png", size: 256, forceStatic: true });
        const response = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (response.ok) return `data:image/png;base64,${Buffer.from(await response.arrayBuffer()).toString("base64")}`;
    } catch (error) {
        console.warn("Avatar could not be loaded for card:", error.message);
    }
    return null;
}
function baseFont() {
    return "Noto Sans Arabic, Noto Sans, DejaVu Sans, Arial, sans-serif";
}
async function renderRankCard({ member, level, xp, required, rank, type = "text", language = "en" }) {
    const avatar = await avatarData(member);
    const ar = language === "ar";
    const percent = level >= 50 ? 100 : Math.min(100, (xp / required) * 100);
    const nickname = shortName(member.displayName || member.user.username);
    const kind = type === "voice" ? (ar ? "صوتي" : "VOICE") : (ar ? "كتابي" : "TEXT");
    const labels = ar
        ? { level: "المستوى", xp: "الخبرة", user: "المستخدم", rank: "الترتيب" }
        : { level: "LEVEL", xp: "XP", user: "USER", rank: "RANK" };
    const avatarNode = avatar
        ? `<image href="${avatar}" x="42" y="82" width="156" height="156" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>`
        : `<circle cx="120" cy="160" r="78" fill="${COLORS.secondary}"/><text x="120" y="178" text-anchor="middle" font-size="54" fill="${COLORS.primary}">${escape(nickname.slice(0, 1).toUpperCase())}</text>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="320">
      <defs><linearGradient id="bg" x1="0" x2="1" y1="0" y2="1"><stop stop-color="${COLORS.gradientStart}"/><stop offset="1" stop-color="${COLORS.dark}"/></linearGradient><clipPath id="avatar"><circle cx="120" cy="160" r="78"/></clipPath></defs>
      <rect width="1000" height="320" rx="24" fill="url(#bg)"/><rect x="7" y="7" width="986" height="306" rx="20" fill="none" stroke="${COLORS.primary}" stroke-width="7"/>
      <path d="M0 42 L42 0 H160 L0 160Z M1000 278 L958 320 H840 L1000 160Z" fill="${COLORS.secondary}" opacity=".8"/>
      <circle cx="120" cy="160" r="88" fill="${COLORS.dark}" stroke="${COLORS.primary}" stroke-width="6"/>${avatarNode}
      <text x="238" y="90" font-family="${baseFont()}" font-size="17" letter-spacing="2" fill="${COLORS.muted}">${labels.user} • ${kind}</text>
      <text x="238" y="132" font-family="${baseFont()}" font-size="38" font-weight="700" fill="${COLORS.text}">${escape(nickname)}</text>
      <text x="238" y="160" font-family="${baseFont()}" font-size="18" fill="${COLORS.muted}">${escape(member.user.username)}</text>
      <text x="900" y="62" text-anchor="end" font-family="${baseFont()}" font-size="16" fill="${COLORS.muted}">${labels.rank}</text>
      <text x="900" y="100" text-anchor="end" font-family="${baseFont()}" font-size="34" font-weight="700" fill="${COLORS.primary}">#${String(rank).padStart(2, "0")}</text>
      <text x="238" y="217" font-family="${baseFont()}" font-size="17" fill="${COLORS.muted}">${labels.level} ${level}</text>
      <text x="900" y="217" text-anchor="end" font-family="${baseFont()}" font-size="17" fill="${COLORS.muted}">${xp} / ${required} ${labels.xp}</text>
      <rect x="238" y="235" width="662" height="22" rx="11" fill="${COLORS.dark}"/><rect x="238" y="235" width="${Math.max(0, 662 * percent / 100)}" height="22" rx="11" fill="${COLORS.primary}"/>
      <text x="238" y="286" font-family="${baseFont()}" font-size="16" fill="${COLORS.muted}">${Math.round(percent)}%</text>
    </svg>`;
    return sharp(Buffer.from(svg)).png().toBuffer();
}

async function renderMemberCard({ member, guild, type, language = "en" }) {
    const avatar = await avatarData(member);
    const ar = language === "ar";
    const title = type === "goodbye" ? (ar ? "إلى اللقاء" : "GOODBYE") : (ar ? "أهلًا بك" : "WELCOME");
    const message = type === "goodbye"
        ? (ar ? `${member.user.username} غادر الخادم.` : `${member.user.username} has left the server.`)
        : (ar ? `مرحبًا ${member.user.username}!` : `Welcome ${member.user.username}!`);
    const avatarNode = avatar
        ? `<image href="${avatar}" x="36" y="78" width="144" height="144" preserveAspectRatio="xMidYMid slice" clip-path="url(#avatar)"/>`
        : `<circle cx="108" cy="150" r="68" fill="${COLORS.secondary}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300"><defs><linearGradient id="bg" x1="0" x2="1"><stop stop-color="${COLORS.gradientStart}"/><stop offset="1" stop-color="${COLORS.dark}"/></linearGradient><clipPath id="avatar"><circle cx="108" cy="150" r="68"/></clipPath></defs><rect width="600" height="300" rx="22" fill="url(#bg)"/><rect x="6" y="6" width="588" height="288" rx="18" fill="none" stroke="${COLORS.primary}" stroke-width="6"/>${avatarNode}<text x="210" y="78" font-family="${baseFont()}" font-size="22" letter-spacing="2" fill="${COLORS.primary}">${title}</text><text x="210" y="125" font-family="${baseFont()}" font-size="28" font-weight="700" fill="${COLORS.text}">${escape(message)}</text><text x="210" y="170" font-family="${baseFont()}" font-size="18" fill="${COLORS.muted}">${escape(guild.name)}</text><text x="210" y="211" font-family="${baseFont()}" font-size="16" fill="${COLORS.muted}">${ar ? "عدد الأعضاء" : "Members"}: ${guild.memberCount}</text><text x="36" y="270" font-family="${baseFont()}" font-size="14" fill="${COLORS.muted}">DartelX • Midnight UI V1</text></svg>`;
    return sharp(Buffer.from(svg)).png().toBuffer();
}
module.exports = { renderRankCard, renderMemberCard, shortName };
