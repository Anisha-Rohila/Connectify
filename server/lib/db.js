import mongoose from "mongoose";
import dns from "dns";

// Some networks (notably certain Windows setups) cannot resolve MongoDB Atlas "mongodb+srv" records
// with the default DNS servers (error: "querySrv ECONNREFUSED"). Set DNS_SERVERS in .env to work
// around it, e.g. DNS_SERVERS=8.8.8.8,8.8.4.4
const applyDnsOverride = () => {
    const servers = (process.env.DNS_SERVERS || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
    if (servers.length) dns.setServers(servers);
};

// Kept the original (misspelled) export name so existing imports keep working.
export const connnectDB = async () => {
    const uri = process.env.MONGODB_URI;
    if (!uri) {
        console.error("MONGODB_URI is not set. Copy server/.env.example to server/.env and fill it in.");
        return false;
    }
    applyDnsOverride();
    try {
        mongoose.connection.on("connected", () => console.log("Database Connected"));
        await mongoose.connect(uri, { dbName: process.env.MONGODB_DB_NAME || "connectify" });
        return true;
    } catch (error) {
        console.error("Database connection failed:", error.message);
        return false;
    }
};

export const connectDB = connnectDB;
