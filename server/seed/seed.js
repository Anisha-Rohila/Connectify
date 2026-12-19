/**
 * Connectify demo-data seed script.
 *
 *   npm run seed                 -> creates demo users + sample conversations (safe to run repeatedly)
 *   npm run seed:clear           -> removes ONLY demo users (isDemo: true) and messages between them
 *
 * Guarantees:
 *  - It is NEVER run automatically when the server starts.
 *  - Existing users are never modified or overwritten (matched by email, skipped if present).
 *  - Messages are only created for a pair of demo users that has no messages yet.
 *  - Passwords are bcrypt-hashed. Demo accounts are flagged isDemo and labelled "Demo" in the UI.
 *  - All data is fictional; e-mails use the reserved example.com domain.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connnectDB } from "../lib/db.js";
import User from "../models/User.js";
import Message from "../models/Message.js";
import { pathToFileURL } from "node:url";
import { demoUsers, demoConversations, DEMO_PASSWORD } from "./demoData.js";

const MIN = 60 * 1000;

const initials = (name) =>
    name.split(/\s+/).map((p) => p[0]).slice(0, 2).join("").toUpperCase();

// Self-contained generated avatar (no external service, no real photos)
const avatarFor = (name, hue) => {
    const svg =
        `<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">` +
        `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" stop-color="hsl(${hue},70%,55%)"/><stop offset="1" stop-color="hsl(${(hue + 40) % 360},70%,38%)"/>` +
        `</linearGradient></defs><rect width="256" height="256" fill="url(#g)"/>` +
        `<text x="128" y="152" font-family="Arial,Helvetica,sans-serif" font-size="96" font-weight="700" ` +
        `fill="#fff" text-anchor="middle">${initials(name)}</text></svg>`;
    return `data:image/svg+xml;base64,${Buffer.from(svg).toString("base64")}`;
};

export const clearDemo = async () => {
    const demo = await User.find({ isDemo: true }).select("_id");
    const ids = demo.map((u) => u._id);
    const msgs = await Message.deleteMany({ senderId: { $in: ids }, receiverId: { $in: ids } });
    const users = await User.deleteMany({ _id: { $in: ids } });
    console.log(`Removed ${users.deletedCount} demo user(s) and ${msgs.deletedCount} demo message(s).`);
};

export const seed = async () => {
    const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10);
    const byKey = {};
    let createdUsers = 0;

    for (const [index, u] of demoUsers.entries()) {
        let user = await User.findOne({ email: u.email });
        if (user) {
            console.log(`  = user exists, left untouched: ${u.email}`);
        } else {
            user = await User.create({
                fullName: u.fullName,
                email: u.email,
                password: passwordHash,
                bio: u.bio,
                statusMessage: u.statusMessage,
                profilePic: avatarFor(u.fullName, (index * 47 + 260) % 360),
                isDemo: true,
                // A past timestamp only; nobody is shown as online unless they really log in.
                lastSeen: new Date(Date.now() - (30 + index * 55) * MIN),
            });
            createdUsers++;
            console.log(`  + user created: ${u.email}`);
        }
        byKey[u.key] = user;
    }

    let createdMessages = 0;
    for (const convo of demoConversations) {
        const a = byKey[convo.between[0]];
        const b = byKey[convo.between[1]];
        if (!a || !b) continue;

        const already = await Message.exists({
            $or: [
                { senderId: a._id, receiverId: b._id },
                { senderId: b._id, receiverId: a._id },
            ],
        });
        if (already) {
            console.log(`  = conversation ${convo.between.join(" <-> ")} already has messages, skipped`);
            continue;
        }

        const created = [];
        for (const m of convo.messages) {
            const sender = byKey[m.from];
            const receiver = sender._id.equals(a._id) ? b : a;
            const at = new Date(Date.now() - m.minutesAgo * MIN);
            const seen = m.state === "seen";
            const delivered = m.state === "seen" || m.state === "delivered";
            const doc = await Message.create({
                senderId: sender._id,
                receiverId: receiver._id,
                text: m.text,
                delivered,
                deliveredAt: delivered ? at : null,
                seen,
                seenAt: seen ? at : null,
                replyTo: m.replyTo !== undefined ? created[m.replyTo]._id : null,
                reactions: (m.reactions || []).map((r) => ({ userId: byKey[r.by]._id, emoji: r.emoji })),
                createdAt: at,
                updatedAt: at,
            });
            created.push(doc);
            createdMessages++;
        }
        console.log(`  + conversation ${convo.between.join(" <-> ")}: ${created.length} messages`);
    }

    console.log(`\nDone. ${createdUsers} user(s) and ${createdMessages} message(s) created.`);
    console.log(`Demo accounts log in with the password from DEMO_PASSWORD (default documented in README).`);
};

const main = async () => {
    const args = process.argv.slice(2);
    const connected = await connnectDB();
    if (!connected) process.exit(1);
    try {
        if (args.includes("--clear")) {
            if (!args.includes("--yes")) {
                console.log("This removes all demo users and their messages. Re-run with: npm run seed:clear -- --yes");
            } else {
                await clearDemo();
            }
        } else {
            await seed();
        }
    } catch (error) {
        console.error("Seeding failed:", error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.disconnect();
    }
};

// Only run when executed directly (npm run seed), not when imported by tests
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
