
import path from "node:path";
import { TextDecoder } from "node:util";
import { fileTypeFromBuffer } from "file-type";
import yauzl from "yauzl";

// Supported file extensions and their detected MIME types
const supportedTypes = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".pdf": "application/pdf",
};

// Office document signatures inside ZIP archives
const officeFiles = {
  ".docx": "word/document.xml",
  ".xlsx": "xl/workbook.xml",
  ".pptx": "ppt/presentation.xml",
};

// Inspect Office ZIP archive contents
const validateOfficeFile = (buffer, requiredFile) => {
  return new Promise((resolve) => {
    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true },
      (error, zipfile) => {
        if (error || !zipfile) {
          return resolve(false);
        }

        // ZIP safety limits
        const MAX_ENTRIES = 2000;
        const MAX_ENTRY_SIZE = 25 * 1024 * 1024;
        const MAX_TOTAL_SIZE = 100 * 1024 * 1024;
        const MAX_COMPRESSION_RATIO = 100;

        let entryCount = 0;
        let totalUncompressedSize = 0;

        let hasContentTypes = false;
        let hasRequiredFile = false;
        let hasRelationships = false;

        let settled = false;

        const finish = (result) => {
          if (settled) return;

          settled = true;

          try {
            zipfile.close();
          } catch (error) {
            // Ignore cleanup errors
          }

          resolve(result);
        };

        zipfile.on("error", () => finish(false));

        zipfile.on("entry", (entry) => {
          entryCount++;

          // Limit number of ZIP entries
          if (entryCount > MAX_ENTRIES) {
            return finish(false);
          }

          const compressedSize = entry.compressedSize;
          const uncompressedSize = entry.uncompressedSize;

          // Reject encrypted entries
          if (entry.generalPurposeBitFlag & 0x1) {
            return finish(false);
          }

          // Reject unusually large individual entries
          if (uncompressedSize > MAX_ENTRY_SIZE) {
            return finish(false);
          }

          totalUncompressedSize += uncompressedSize;

          // Limit total uncompressed archive size
          if (totalUncompressedSize > MAX_TOTAL_SIZE) {
            return finish(false);
          }

          // Check compression ratio
          if (
            uncompressedSize > 0 &&
            (
              compressedSize === 0 ||
              uncompressedSize / compressedSize >
                MAX_COMPRESSION_RATIO
            )
          ) {
            return finish(false);
          }

          const name = entry.fileName;

          if (name === "[Content_Types].xml") {
            hasContentTypes = true;
          }

          if (name === requiredFile) {
            hasRequiredFile = true;
          }

          if (name === "_rels/.rels") {
            hasRelationships = true;
          }

          zipfile.readEntry();
        });

        zipfile.on("end", () => {
          finish(
            hasContentTypes &&
            hasRequiredFile &&
            hasRelationships
          );
        });

        zipfile.readEntry();
      }
    );
  });
};


// Validate plain text files
const validateTextFile = (buffer) => {
  try {
    const decoder = new TextDecoder("utf-8", {
      fatal: true,
    });

    const content = decoder.decode(buffer);

    // Reject binary content containing null bytes
    if (content.includes("\0")) {
      return false;
    }

    return true;
  } catch {
    return false;
  }
};

const validateAttachment = async (req, res, next) => {
  try {
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        success: false,
        message: "Attachment is required",
      });
    }

    if (!file.size || !file.buffer?.length) {
      return res.status(400).json({
        success: false,
        message: "Attachment cannot be empty",
      });
    }

    const extension = path
      .extname(file.originalname)
      .toLowerCase();

    let detectedMimeType;
    let fileType;

    // Check Office documents
    if (officeFiles[extension]) {
      const isValidOfficeFile = await validateOfficeFile(
        file.buffer,
        officeFiles[extension]
      );

      if (!isValidOfficeFile) {
        return res.status(400).json({
          success: false,
          message: "Invalid Office document",
        });
      }

      detectedMimeType =
        "application/vnd.openxmlformats-officedocument." +
        (
          extension === ".docx"
            ? "wordprocessingml.document"
            : extension === ".xlsx"
              ? "spreadsheetml.sheet"
              : "presentationml.presentation"
        );

      fileType = "document";
    } else if (extension === ".txt") {
      // TXT has no unique magic-byte signature
      if (!validateTextFile(file.buffer)) {
        return res.status(400).json({
          success: false,
          message: "Invalid text file",
        });
      }

      detectedMimeType = "text/plain";
      fileType = "document";
    } else {
      // Inspect actual binary file signature
      const detected = await fileTypeFromBuffer(file.buffer);

      if (!detected) {
        return res.status(400).json({
          success: false,
          message: "Unable to identify file format",
        });
      }

      detectedMimeType = detected.mime;

      if (supportedTypes[extension] !== detectedMimeType) {
        return res.status(400).json({
          success: false,
          message: "File extension does not match its actual content",
        });
      }

      fileType = detectedMimeType.startsWith("image/")
        ? "image"
        : detectedMimeType.startsWith("video/")
          ? "video"
          : "document";
    }

    // Save validated information for the controller
    req.validatedAttachment = {
      mimeType: detectedMimeType,
      fileType,
      resourceType:
        fileType === "image"
          ? "image"
          : fileType === "video"
            ? "video"
            : "raw",
    };

    next();
  } catch (error) {
    next(error);
  }
};

export default validateAttachment;
