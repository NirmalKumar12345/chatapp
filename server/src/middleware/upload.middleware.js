import multer from "multer";
import { CloudinaryStorage } from "multer-storage-cloudinary";
import cloudinary from "../config/cloudinary.js";

// Profile picture formats
const profileMimeTypes = [
"image/jpeg",
"image/png",
"image/webp",
]

// Chat attachment formats
const chatMimeTypes = [
  // Images
  "image/jpeg",
  "image/png",
  "image/webp",

  // Videos
  "video/mp4",
  "video/webm",

  // Documents
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "text/plain",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
];

const profileStorage = new CloudinaryStorage({
  cloudinary,
  params: {
    folder: "chatapp/profilePics",
    resource_type: "image",
    allowed_formats: ["jpg", "jpeg", "png", "webp"],
  },
});

// Profile picture validation
const profileFileFilter = (req,file,callback)=>{
    if(!profileMimeTypes.includes(file.mimetype)){
        const err = new Error("Invalid file type. Only JPEG, PNG, and WEBP are allowed.");
        err.status = 400;
        return callback(err);
    }
    callback(null,true);
};

// Chat attachment validation
const chatFileFilter = (req,file,callback)=>{
  if(
    !chatMimeTypes.includes(file.mimetype) &&
    file.mimetype !== "application/octet-stream"
  ){
    const err = new Error("Unsupported File Format.");
    err.status = 400;
    return callback(err);
  }
  callback(null,true)
}

// Existing profile picture upload: Cloudinary storage
const upload = multer({ storage: profileStorage, fileFilter: profileFileFilter, limits: { fileSize: 5 * 1024 * 1024, files: 1 } }); // Limit file size to 5MB

// chat attachment upload: Memory storage
export const chatUpload = multer({
  storage: multer.memoryStorage(),
  fileFilter: chatFileFilter,
  limits: {
    fileSize: 25 * 1024 * 1024, // 25 MB
    files: 1,
    fields: 2,
    parts: 3,
    fieldNameSize: 50,
    fieldSize: 10 * 1024, // 10 KB per text field
  },
});


export default upload;