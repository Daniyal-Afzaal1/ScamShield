import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
});

// "authenticated" means the file has no public link, only signed links we create for admins
const uploadEvidence = async (file) => {
    const result = await cloudinary.uploader.upload(file.path, {
        folder: "scamshield/evidence",
        resource_type: "auto",
        type: "authenticated",
    });

    return {
        publicId: result.public_id,
        resourceType: result.resource_type,
        format: result.format,
        mimeType: file.detectedMime,
        sizeBytes: result.bytes,
    };
};

// temporary download link (10 minutes), only ever created for admins
const getEvidenceUrl = (evidence) =>
    cloudinary.utils.private_download_url(evidence.publicId, evidence.format || "", {
        resource_type: evidence.resourceType,
        type: "authenticated",
        expires_at: Math.floor(Date.now() / 1000) + 600,
    });

export { uploadEvidence, getEvidenceUrl };
