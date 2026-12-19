import { v2 as cloudinary } from "cloudinary";

export const isCloudinaryConfigured = () =>
    Boolean(
        process.env.CLOUDINARY_CLOUD_NAME &&
        process.env.CLOUDINARY_API_KEY &&
        process.env.CLOUDINARY_API_SECRET
    );

let configured = false;
const ensureConfigured = () => {
    if (configured) return;
    cloudinary.config({
        cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
    });
    configured = true;
};

export class UploadNotConfiguredError extends Error {
    constructor() {
        super("Image upload is not configured on the server (missing Cloudinary keys)");
        this.name = "UploadNotConfiguredError";
    }
}

/** Uploads a (pre-validated) base64 data URL and returns the secure URL. */
export const uploadImage = async (dataUrl, folder = "connectify") => {
    if (!isCloudinaryConfigured()) throw new UploadNotConfiguredError();
    ensureConfigured();
    const result = await cloudinary.uploader.upload(dataUrl, { folder, resource_type: "image" });
    return result.secure_url;
};

export default cloudinary;
