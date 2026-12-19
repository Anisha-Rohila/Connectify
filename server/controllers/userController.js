import bcrypt from "bcryptjs";
import { uploadImage, UploadNotConfiguredError } from "../lib/cloudinary.js";
import { generateToken } from "../lib/utils.js";
import { ok, fail, serverError } from "../lib/response.js";
import {
    validateSignup,
    validateProfileUpdate,
    validateImageDataUrl,
    normalizeEmail,
} from "../lib/validators.js";
import { broadcast } from "../lib/socket.js";
import User from "../models/User.js";

// Case-insensitive email lookup that also matches older accounts stored with capital letters.
const findByEmail = (email) =>
    User.findOne({ email }).collation({ locale: "en", strength: 2 });

// Sign up a new user:
export const signup = async (req, res) => {
    try {
        const { errors, values } = validateSignup(req.body);
        if (Object.keys(errors).length > 0) {
            return fail(res, 400, Object.values(errors)[0], errors);
        }

        const existing = await findByEmail(values.email);
        if (existing) return fail(res, 409, "An account with this email already exists");

        // Optional profile picture: validate first, upload only after the user is created
        const { profilePic } = req.body;
        if (profilePic) {
            const check = validateImageDataUrl(profilePic);
            if (!check.ok) return fail(res, 400, check.error, { profilePic: check.error });
        }

        // Encrypting the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(req.body.password, salt);

        const newUser = await User.create({ ...values, password: hashedPassword });

        let warning;
        if (profilePic) {
            try {
                newUser.profilePic = await uploadImage(profilePic, "connectify/avatars");
                await newUser.save();
            } catch (error) {
                // The account is valid even if the picture could not be stored.
                warning = error instanceof UploadNotConfiguredError
                    ? "Account created, but the profile picture was skipped because image upload is not configured."
                    : "Account created, but the profile picture could not be uploaded. You can add it from your profile.";
                console.error("[signup] avatar upload failed:", error.message);
            }
        }

        const token = generateToken(newUser._id);
        return ok(
            res,
            { userData: newUser, token, message: warning || "Account created successfully", ...(warning ? { warning } : {}) },
            201
        );
    } catch (error) {
        if (error?.code === 11000) return fail(res, 409, "An account with this email already exists");
        return serverError(res, error, "signup");
    }
};

// Login user:
export const login = async (req, res) => {
    try {
        const email = normalizeEmail(req.body?.email);
        const { password, rememberMe } = req.body || {};

        if (!email || typeof password !== "string" || !password) {
            return fail(res, 400, "Email and password are required");
        }

        // password has select:false on the schema, so ask for it explicitly
        const userData = await findByEmail(email).select("+password");

        // Same message for "no such user" and "wrong password" so accounts cannot be enumerated.
        const isPasswordCorrect = userData ? await bcrypt.compare(password, userData.password) : false;
        if (!userData || !isPasswordCorrect) {
            return fail(res, 401, "Invalid email or password");
        }

        const token = generateToken(userData._id, Boolean(rememberMe));
        return ok(res, { userData, token, message: "Login successful" });
    } catch (error) {
        return serverError(res, error, "login");
    }
};

// Whether the user is authenticated or not?
export const checkAuth = (req, res) => {
    return ok(res, { user: req.user });
};

// Controller to update user profile details:
export const updateProfile = async (req, res) => {
    try {
        const { profilePic } = req.body;
        const { errors, values } = validateProfileUpdate(req.body);
        if (Object.keys(errors).length > 0) {
            return fail(res, 400, Object.values(errors)[0], errors);
        }

        const update = { ...values };

        if (profilePic) {
            const check = validateImageDataUrl(profilePic);
            if (!check.ok) return fail(res, 400, check.error, { profilePic: check.error });
            try {
                update.profilePic = await uploadImage(profilePic, "connectify/avatars");
            } catch (error) {
                if (error instanceof UploadNotConfiguredError) return fail(res, 503, error.message);
                console.error("[profile] upload failed:", error.message);
                return fail(res, 502, "Could not upload the image. Please try again.");
            }
        }

        const updatedUser = await User.findByIdAndUpdate(req.user._id, update, {
            new: true,
            runValidators: true,
        });

        // Let other connected users see the new name / picture / status immediately
        broadcast("userUpdated", { user: updatedUser });

        return ok(res, { user: updatedUser, message: "Profile updated" });
    } catch (error) {
        return serverError(res, error, "updateProfile");
    }
};
