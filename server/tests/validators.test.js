import test from "node:test";
import assert from "node:assert/strict";
import {
    validateSignup, validatePasswordStrength, validateImageDataUrl, isValidObjectId,
    validateProfileUpdate, escapeRegex, normalizeEmail, ALLOWED_REACTIONS, MAX_IMAGE_BYTES,
} from "../lib/validators.js";

test("signup: valid input passes and normalises email", () => {
    const { errors, values } = validateSignup({
        fullName: "  Test User ", email: " Test@Example.COM ", password: "Passw0rdX", confirmPassword: "Passw0rdX",
    });
    assert.deepEqual(errors, {});
    assert.equal(values.email, "test@example.com");
    assert.equal(values.fullName, "Test User");
});

test("signup: collects every error", () => {
    const { errors } = validateSignup({ fullName: "A", email: "nope", password: "short", confirmPassword: "x" });
    assert.ok(errors.fullName && errors.email && errors.password && errors.confirmPassword);
});

test("signup: mismatching confirm password is rejected", () => {
    const { errors } = validateSignup({ fullName: "Anna Lee", email: "a@b.co", password: "Passw0rdX", confirmPassword: "Passw0rdY" });
    assert.equal(errors.confirmPassword, "Passwords do not match");
});

test("password strength rules", () => {
    assert.ok(validatePasswordStrength("short1"));
    assert.ok(validatePasswordStrength("alllettersss"));
    assert.ok(validatePasswordStrength("12345678"));
    assert.equal(validatePasswordStrength("Passw0rdX"), null);
});

test("image data URL validation", () => {
    assert.equal(validateImageDataUrl("data:image/png;base64,iVBORw0KGgo=").ok, true);
    assert.equal(validateImageDataUrl("data:image/svg+xml;base64,PHN2Zz4=").ok, false);
    assert.equal(validateImageDataUrl("data:text/html;base64,PGgxPg==").ok, false);
    assert.equal(validateImageDataUrl("http://evil.example/x.png").ok, false);
    const big = "data:image/jpeg;base64," + "A".repeat(Math.ceil(((MAX_IMAGE_BYTES + 10) * 4) / 3));
    assert.equal(validateImageDataUrl(big).ok, false);
});

test("object id validation", () => {
    assert.equal(isValidObjectId("64b7f0c2a1b2c3d4e5f60718"), true);
    assert.equal(isValidObjectId("123"), false);
    assert.equal(isValidObjectId({ $ne: null }), false);
});

test("profile update validation", () => {
    assert.ok(validateProfileUpdate({ bio: "x".repeat(161) }).errors.bio);
    assert.ok(validateProfileUpdate({ statusMessage: "x".repeat(81) }).errors.statusMessage);
    assert.deepEqual(validateProfileUpdate({ bio: " hi " }).values, { bio: "hi" });
});

test("misc helpers", () => {
    assert.equal(escapeRegex("a.b*c"), "a\\.b\\*c");
    assert.equal(normalizeEmail(42), "");
    assert.equal(ALLOWED_REACTIONS.length, 5);
});
