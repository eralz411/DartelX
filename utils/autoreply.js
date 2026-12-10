const fs = require("node:fs");
const path = require("node:path");
const { randomUUID } = require("node:crypto");

const directory = process.env.DATA_DIR ||
    path.join(__dirname, "../data");

const file = path.join(directory, "autoreplies.json");

const MAX_REPLIES = 50;

function read() {
    if (!fs.existsSync(file)) return {};

    try {
        const value = JSON.parse(
            fs.readFileSync(file, "utf8")
        );

        return value && typeof value === "object"
            ? value
            : {};
    } catch (error) {
        console.error("Unable to read auto-replies data:", error);
        return {};
    }
}

function save(data) {
    fs.mkdirSync(directory, {
        recursive: true
    });

    fs.writeFileSync(
        file + ".tmp",
        JSON.stringify(data, null, 2)
    );

    fs.renameSync(file + ".tmp", file);
}

function normalize(text) {
    return String(text ?? "")
        .trim()
        .toLowerCase();
}

function getReplies(guildId) {
    const data = read();

    return data[guildId] || [];
}

function addReply(guildId, trigger, responses) {
    const data = read();

    data[guildId] ??= [];

    const replies = data[guildId];

    if (replies.length >= MAX_REPLIES) {
        return null;
    }

    trigger = String(trigger ?? "").trim();

    responses = (Array.isArray(responses)
        ? responses
        : [responses])
        .map(x => String(x ?? "").trim())
        .filter(Boolean)
        .slice(0, 3);

    if (!trigger || !responses.length) {
        return null;
    }

    if (trigger.length > 100 ||
        responses.some(x => x.length > 500)) {
        return null;
    }

    if (replies.some(reply =>
        normalize(reply.trigger) === normalize(trigger)
    )) {
        return null;
    }

    const reply = {
        id: randomUUID(),
        trigger,
        responses,
        enabled: true,
        mode: "exact",
        roleId: null,
        channelId: null,
        createdAt: Date.now()
    };

    replies.push(reply);

    save(data);

    return reply;
}

function updateReply(guildId, replyId, changes) {
    const data = read();

    const replies = data[guildId] || [];

    const reply = replies.find(
        x => x.id === replyId
    );

    if (!reply) return null;

    const updated = {
        ...reply
    };

    if (changes.trigger !== undefined) {
        const trigger = String(
            changes.trigger
        ).trim();

        if (!trigger || trigger.length > 100) {
            return null;
        }

        const duplicate = replies.some(x =>
            x.id !== replyId &&
            normalize(x.trigger) === normalize(trigger)
        );

        if (duplicate) return null;

        updated.trigger = trigger;
    }

    if (changes.responses !== undefined) {
        if (!Array.isArray(changes.responses)) {
            return null;
        }

        const responses = changes.responses
            .map(x => String(x ?? "").trim())
            .filter(Boolean)
            .slice(0, 3);

        if (!responses.length ||
            responses.some(x => x.length > 500)) {
            return null;
        }

        updated.responses = responses;
    }

    if (changes.enabled !== undefined) {
        updated.enabled = Boolean(changes.enabled);
    }

    if (changes.mode !== undefined) {
        if (!["exact", "contains"].includes(
            changes.mode
        )) return null;

        updated.mode = changes.mode;
    }

    if (changes.roleId !== undefined) {
        updated.roleId = changes.roleId || null;
    }

    if (changes.channelId !== undefined) {
        updated.channelId = changes.channelId || null;
    }

    Object.assign(reply, updated);

    save(data);

    return reply;
}

function deleteReply(guildId, replyId) {
    const data = read();

    const replies = data[guildId] || [];

    const index = replies.findIndex(
        x => x.id === replyId
    );

    if (index === -1) return false;

    replies.splice(index, 1);

    save(data);

    return true;
}

module.exports = {
    getReplies,
    addReply,
    updateReply,
    deleteReply,
    normalize,
    MAX_REPLIES
};
