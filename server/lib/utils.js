import jwt from "jsonwebtoken";

// Function to generate a token for a user. Tokens now expire (default 7 days, 30 days with "remember me").
export const generateToken = (userId, rememberMe = false) => {
    const expiresIn = rememberMe
        ? process.env.JWT_REMEMBER_EXPIRES_IN || "30d"
        : process.env.JWT_EXPIRES_IN || "7d";
    return jwt.sign({ userId }, process.env.JWT_SECRET, { expiresIn });
};
