// DartelX — Midnight UI V1

const icons = {
    // Interface
    Check: ["IMG_9188", "1580330443578933449"],
    Cross: ["IMG_9204", "1580330381897502770"],
    Menu: ["IMG_9217", "1580331683444424764"],
    Home: ["IMG_9218", "1580331685994561706"],
    Settings: ["IMG_9181", "1580330349383262310"],
    Info: ["IMG_9196", "1580330419944038440"],
    Search: ["IMG_9180", "1580330351547392100"],
    Refresh: ["IMG_9178", "1580330358271115295"],
    Back: ["IMG_9215", "1580331688293302342"],
    Next: ["IMG_9212", "1580331691245969549"],
    Power: ["IMG_9177", "1580330360967929947"],
    Bell: ["IMG_9219", "1580331694223917227"],

    // Moderation
    Lock: ["IMG_9198", "1580330414457753640"],
    Unlock: ["IMG_9195", "1580330422804684940"],
    UserBan: ["IMG_9183", "1580330456358985809"],
    UserMinus: ["IMG_9197", "1580330416802627589"],
    ShieldCheck: ["IMG_9166", "1580332043500257471"],
    Warning: ["IMG_9193", "1580330428131311796"],
    Broom: ["IMG_9205", "1580330400478396469"],
    Trash: ["IMG_9226", "1580331696950218895"],
    Role: ["IMG_9189", "1580330440487739603"],
    Clock: ["IMG_9167", "1580332048743145592"],

    // General
    User: ["IMG_9202", "1580330404299415572"],
    UserPlus: ["IMG_9192", "1580330431369191676"],
    Ping: ["IMG_9221", "1580331700989464616"],
    Language: ["IMG_9169", "1580332040685883422"],
    AFK: ["IMG_9182", "1580330347059744979"],
    Bot: ["IMG_9191", "1580330434854916136"],
    Image: ["IMG_9187", "1580330445990527006"],
    Edit: ["IMG_9186", "1580330448607908010"],
    Link: ["IMG_9179", "1580330355066404996"],

    // Systems
    Ticket: ["IMG_9165", "1580332046289469582"],
    Logs: ["IMG_9220", "1580331703568957510"],
    Transcript: ["IMG_9213", "1580331706303389817"],
    Suggestion: ["IMG_9210", "1580331709382262794"],
    Reply: ["IMG_9223", "1580331928295444621"],
    Folder: ["IMG_9228", "1580331713006141551"],
    Send: ["IMG_9190", "1580330437555920926"],
    Download: ["IMG_9211", "1580331954803318784"],

    // Music
    Music: ["IMG_9203", "1580330384833646622"],
    Play: ["IMG_9207", "1580330394140811395"],
    Pause: ["IMG_9225", "1580331721126060043"],
    Stop: ["IMG_9227", "1580331725433610260"],
    Skip: ["IMG_9214", "1580331717594447892"],
    Loop: ["IMG_9208", "1580330391166787715"],
    Shuffle: ["IMG_9168", "1580332038169428019"],
    Volume: ["IMG_9184", "1580330454035341452"],
    Queue: ["IMG_9200", "1580330409399550033"],

    // Games & Economy
    Coin: ["IMG_9164", "1580332052111298650"],
    Shop: ["IMG_9185", "1580330451254644736"],
    Gift: ["IMG_9209", "1580330388247806214"],
    Trophy: ["IMG_9216", "1580331731024740472"],
    Inventory: ["IMG_9224", "1580331733558100079"],
    Star: ["IMG_9222", "1580331728344715334"],
    Heart: ["IMG_9199", "1580330412083777748"],
    Dice: ["IMG_9201", "1580330406467739699"],

    // Categories
    General: ["IMG_9206", "1580330397403713566"],
    Games: ["IMG_9194", "1580330425455218748"]
};

const emojis = Object.fromEntries(
    Object.entries(icons).map(([key, [name, id]]) => [
        key,
        `<:${name}:${id}>`
    ])
);

// Aliases
emojis.Rank = emojis.User;
emojis.Ban = emojis.UserBan;
emojis.Kick = emojis.UserMinus;
emojis.Welcome = emojis.UserPlus;
emojis.Goodbye = emojis.UserMinus;
emojis.Clear = emojis.Broom;
emojis.Delete = emojis.Trash;
emojis.Timeout = emojis.Clock;
emojis.Moderation = emojis.ShieldCheck;
emojis.Systems = emojis.Settings;
emojis.Resume = emojis.Play;

module.exports = Object.freeze(emojis);