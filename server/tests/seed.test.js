import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { seed } from "../seed/seed.js";
import { demoUsers, demoConversations, DEMO_PASSWORD } from "../seed/demoData.js";

// In-memory fake of the few model methods the seed uses
const makeDb = (existingUsers = []) => {
    const users = [...existingUsers];
    const messages = [];
    let n = 1;
    const oid = () => ({ _id: { equals(o) { return o === this || o?.s === this.s; }, s: n++, toString() { return String(this.s); } } });
    User.findOne = async ({ email }) => users.find((u) => u.email === email) || null;
    User.create = async (doc) => { const u = { ...oid(), ...doc }; users.push(u); return u; };
    Message.exists = async (q) => {
        const ids = q.$or.flatMap((c) => [c.senderId, c.receiverId]);
        return messages.find((m) => ids.includes(m.senderId) && ids.includes(m.receiverId)) || null;
    };
    Message.create = async (doc) => { const m = { ...oid(), ...doc }; messages.push(m); return m; };
    return { users, messages };
};
const quiet = async (fn) => { const log = console.log; console.log = () => {}; try { return await fn(); } finally { console.log = log; } };

test("seed creates demo users with hashed passwords, labelled isDemo, example.com emails", async () => {
    const db = makeDb();
    await quiet(seed);
    assert.equal(db.users.length, demoUsers.length);
    assert.ok(demoUsers.length >= 6 && demoUsers.length <= 8);
    for (const u of db.users) {
        assert.ok(u.email.endsWith("@example.com"));
        assert.equal(u.isDemo, true);
        assert.notEqual(u.password, DEMO_PASSWORD);
        assert.ok(await bcrypt.compare(DEMO_PASSWORD, u.password), "demo user must be able to log in");
        assert.ok(u.profilePic.startsWith("data:image/svg+xml;base64,"), "generated avatar");
        assert.ok(u.lastSeen < new Date(), "lastSeen is in the past; never marked online");
    }
    const expected = demoConversations.reduce((a, c) => a + c.messages.length, 0);
    assert.equal(db.messages.length, expected);
    assert.ok(demoConversations.length >= 3 && demoConversations.length <= 4);
    assert.ok(db.messages.some((m) => m.reactions.length > 0), "has reactions");
    assert.ok(db.messages.some((m) => m.replyTo), "has a reply");
    assert.ok(db.messages.some((m) => !m.seen) && db.messages.some((m) => m.seen), "has read and unread");
});

test("seed never overwrites an existing user and does not duplicate messages when re-run", async () => {
    const real = { _id: { s: 999, equals: () => false }, email: demoUsers[0].email, fullName: "Existing Person", password: "keep-me", isDemo: false };
    const db = makeDb([real]);
    await quiet(seed);
    assert.equal(real.fullName, "Existing Person");
    assert.equal(real.password, "keep-me");
    assert.equal(db.users.filter((u) => u.email === real.email).length, 1);

    const usersAfterFirst = db.users.length, messagesAfterFirst = db.messages.length;
    await quiet(seed); // second run
    assert.equal(db.users.length, usersAfterFirst);
    assert.equal(db.messages.length, messagesAfterFirst);
});
