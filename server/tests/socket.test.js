import test, { before, after } from "node:test";
import assert from "node:assert/strict";
import http from "node:http";
import jwt from "jsonwebtoken";
import { io as connect } from "socket.io-client";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { initSocket } from "../lib/socket.js";

process.env.JWT_SECRET = "test-secret";
const ID1 = "a".repeat(24), ID2 = "b".repeat(24);
const tok = (id) => jwt.sign({ userId: id }, process.env.JWT_SECRET);

// Stub the database layer; everything else (auth, presence, relay) is the real code.
const lastSeenUpdates = [];
let pending = [];
User.exists = async () => true;
User.findByIdAndUpdate = async (id, upd) => { lastSeenUpdates.push({ id, ...upd }); };
Message.find = () => ({ select: async () => pending });
Message.updateMany = async () => ({});

let server, port;
const clients = [];
const open = (token) => {
    const c = connect(`http://localhost:${port}`, { auth: token ? { token } : {}, reconnection: false, forceNew: true });
    clients.push(c);
    return c;
};
const once = (c, ev) => new Promise((res) => c.once(ev, res));
const connected = (c) => new Promise((res, rej) => { c.once("connect", () => res(c)); c.once("connect_error", rej); });

before(async () => {
    server = http.createServer();
    initSocket(server, true);
    await new Promise((r) => server.listen(0, r));
    port = server.address().port;
});
after(async () => {
    clients.forEach((c) => c.close());
    await new Promise((r) => server.close(r));
});

test("socket rejects connections without a token or with a bad token", async () => {
    await assert.rejects(connected(open(null)), /Unauthorized/);
    await assert.rejects(connected(open("garbage")), /Unauthorized/);
    await assert.rejects(connected(open(jwt.sign({ userId: ID1 }, "wrong-secret"))), /Unauthorized/);
});

test("a userId in the query string is NOT trusted (old unauthenticated behaviour)", async () => {
    const c = connect(`http://localhost:${port}`, { query: { userId: ID1 }, reconnection: false, forceNew: true });
    clients.push(c);
    await assert.rejects(connected(c), /Unauthorized/);
});

test("presence, typing relay, multi-tab and lastSeen", async () => {
    const c1 = open(tok(ID1));
    const online1 = once(c1, "getOnlineUsers");
    await connected(c1);
    assert.deepEqual(await online1, [ID1]);

    const c2 = open(tok(ID2));
    const online2 = once(c1, "getOnlineUsers");
    await connected(c2);
    assert.deepEqual((await online2).sort(), [ID1, ID2].sort());

    // typing is relayed only to the intended user
    const typing = once(c2, "typing");
    c1.emit("typing", { to: ID2 });
    assert.deepEqual(await typing, { from: ID1 });
    const stop = once(c2, "stopTyping");
    c1.emit("stopTyping", { to: ID2 });
    assert.deepEqual(await stop, { from: ID1 });

    // second tab of user 1: closing one tab must not mark the user offline
    const c1b = open(tok(ID1));
    await connected(c1b);
    let sawLastSeen = false;
    c2.on("userLastSeen", () => { sawLastSeen = true; });
    c1b.close();
    await new Promise((r) => setTimeout(r, 150));
    assert.equal(sawLastSeen, false);
    assert.equal(lastSeenUpdates.length, 0);

    // closing the last tab: offline + lastSeen persisted + broadcast
    const seen = once(c2, "userLastSeen");
    const list = new Promise((res) => c2.on("getOnlineUsers", (ids) => { if (!ids.includes(ID1)) res(ids); }));
    c1.close();
    const payload = await seen;
    assert.equal(payload.userId, ID1);
    assert.ok(payload.lastSeen);
    assert.deepEqual(await list, [ID2]);
    assert.equal(lastSeenUpdates.length, 1);
    assert.equal(lastSeenUpdates[0].id, ID1);
    c2.close();
});

test("messages waiting for an offline user become 'delivered' when they connect", async () => {
    const sender = open(tok(ID2));
    await connected(sender);
    pending = [{ _id: "m1", senderId: ID2 }];
    const delivered = once(sender, "messagesDelivered");
    const receiver = open(tok(ID1));
    await connected(receiver);
    assert.deepEqual(await delivered, { to: ID1 });
    pending = [];
});
