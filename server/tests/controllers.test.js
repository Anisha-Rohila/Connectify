import test from "node:test";
import assert from "node:assert/strict";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { login, signup } from "../controllers/userController.js";
import { reactToMessage, sendMessage } from "../controllers/messageController.js";

process.env.JWT_SECRET = "test-secret";
const ID1 = "a".repeat(24), ID2 = "b".repeat(24), MSG = "c".repeat(24);

const mockRes = () => {
    const res = { statusCode: 200, body: null };
    res.status = (c) => { res.statusCode = c; return res; };
    res.json = (b) => { res.body = b; return res; };
    return res;
};
const chain = (result) => ({ collation() { return this; }, select: async () => result, then: (ok) => ok(result) });

const hash = await bcrypt.hash("Passw0rdX", 4);
const storedUser = () => ({
    _id: ID1, email: "a@example.com", fullName: "A", password: hash,
    toJSON() { const { password, toJSON, ...rest } = this; return rest; },
});

test("login: unknown email returns 401 instead of crashing (original bug)", async () => {
    User.findOne = () => chain(null);
    const res = mockRes();
    await login({ body: { email: "nobody@example.com", password: "whatever1" } }, res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.success, false);
    assert.equal(res.body.message, "Invalid email or password");
});

test("login: wrong password and unknown email give the same message", async () => {
    User.findOne = () => chain(storedUser());
    const res = mockRes();
    await login({ body: { email: "a@example.com", password: "WrongPass1" } }, res);
    assert.equal(res.statusCode, 401);
    assert.equal(res.body.message, "Invalid email or password");
});

test("login: success returns token (with expiry) and never the password hash", async () => {
    User.findOne = () => chain(storedUser());
    const res = mockRes();
    await login({ body: { email: "A@Example.com", password: "Passw0rdX", rememberMe: true } }, res);
    assert.equal(res.statusCode, 200);
    assert.equal(res.body.success, true);
    const decoded = jwt.verify(res.body.token, process.env.JWT_SECRET);
    assert.equal(decoded.userId, ID1);
    assert.ok(decoded.exp, "token must expire");
    assert.ok(!("password" in JSON.parse(JSON.stringify(res.body.userData))));
});

test("login: missing fields -> 400", async () => {
    const res = mockRes();
    await login({ body: {} }, res);
    assert.equal(res.statusCode, 400);
});

test("signup: validation, duplicate email and success path", async () => {
    let res = mockRes();
    await signup({ body: { fullName: "A", email: "bad", password: "x" } }, res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await signup({ body: { fullName: "Anna Lee", email: "a@example.com", password: "Passw0rdX", confirmPassword: "Nope1234" } }, res);
    assert.equal(res.statusCode, 400);
    assert.equal(res.body.errors.confirmPassword, "Passwords do not match");

    User.findOne = () => chain(storedUser());
    res = mockRes();
    await signup({ body: { fullName: "Anna Lee", email: "a@example.com", password: "Passw0rdX", confirmPassword: "Passw0rdX" } }, res);
    assert.equal(res.statusCode, 409);

    let created;
    User.findOne = () => chain(null);
    User.create = async (doc) => { created = doc; return { _id: ID1, ...doc }; };
    res = mockRes();
    await signup({ body: { fullName: "Anna Lee", email: "New@Example.com", password: "Passw0rdX", confirmPassword: "Passw0rdX" } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(created.email, "new@example.com");
    assert.notEqual(created.password, "Passw0rdX");
    assert.ok(await bcrypt.compare("Passw0rdX", created.password), "password must be stored hashed");
    assert.ok(res.body.token);
});

test("reactions: allowed set, toggle on/off, replace, participant check", async () => {
    let saved = 0;
    const message = { _id: MSG, senderId: ID1, receiverId: ID2, reactions: [], save: async () => { saved++; } };
    Message.findById = async () => message;
    const me = { _id: ID2 };

    let res = mockRes();
    await reactToMessage({ params: { id: MSG }, body: { emoji: "💩" }, user: me }, res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await reactToMessage({ params: { id: MSG }, body: { emoji: "❤️" }, user: me }, res);
    assert.equal(res.body.reactions.length, 1);
    assert.equal(res.body.reactions[0].emoji, "❤️");

    res = mockRes();
    await reactToMessage({ params: { id: MSG }, body: { emoji: "😂" }, user: me }, res); // replaces
    assert.deepEqual(res.body.reactions.map((r) => r.emoji), ["😂"]);

    res = mockRes();
    await reactToMessage({ params: { id: MSG }, body: { emoji: "😂" }, user: me }, res); // same again removes
    assert.equal(res.body.reactions.length, 0);
    assert.equal(saved, 3);

    res = mockRes();
    await reactToMessage({ params: { id: MSG }, body: { emoji: "👍" }, user: { _id: "d".repeat(24) } }, res);
    assert.equal(res.statusCode, 403);
});

test("sendMessage: validation (empty, self, bad image, bad reply target, unknown recipient)", async () => {
    const me = { _id: ID1 };
    let res = mockRes();
    await sendMessage({ params: { id: ID2 }, body: { text: "   " }, user: me }, res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await sendMessage({ params: { id: ID1 }, body: { text: "hi" }, user: me }, res);
    assert.equal(res.statusCode, 400);

    res = mockRes();
    await sendMessage({ params: { id: "nope" }, body: { text: "hi" }, user: me }, res);
    assert.equal(res.statusCode, 400);

    User.exists = async () => true;
    res = mockRes();
    await sendMessage({ params: { id: ID2 }, body: { image: "data:text/html;base64,PGgxPg==" }, user: me }, res);
    assert.equal(res.statusCode, 400);

    Message.findOne = () => ({ select: async () => null });
    res = mockRes();
    await sendMessage({ params: { id: ID2 }, body: { text: "hi", replyTo: MSG }, user: me }, res);
    assert.equal(res.statusCode, 404);

    User.exists = async () => null;
    res = mockRes();
    await sendMessage({ params: { id: ID2 }, body: { text: "hi" }, user: me }, res);
    assert.equal(res.statusCode, 404);
});

test("sendMessage: text message is stored with delivered=false when receiver offline", async () => {
    User.exists = async () => true;
    let doc;
    Message.create = async (d) => { doc = d; return { _id: MSG }; };
    Message.findById = () => ({ populate: async () => ({ _id: MSG, ...doc }) });
    const res = mockRes();
    await sendMessage({ params: { id: ID2 }, body: { text: " hello " }, user: { _id: ID1 } }, res);
    assert.equal(res.statusCode, 201);
    assert.equal(doc.text, "hello");
    assert.equal(doc.delivered, false);
    assert.equal(res.body.newMessage.text, "hello");
});
