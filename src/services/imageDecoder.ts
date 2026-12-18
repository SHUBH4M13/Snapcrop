
import heic2any from "heic2any";

function isHEIC(file: File): boolean {
  return (
    file.type === "image/heic" ||
    file.type === "image/heif" ||
    /\.(heic|heif)$/i.test(file.name)
  );
}

async function convertHEIC(file: File): Promise<Blob> {
  const result = await heic2any({
    blob: file,
    toType: "image/jpeg",
    quality: 0.95,
  });

  return Array.isArray(result) ? result[0] : result;
}

async function normalizeImage(blob: Blob): Promise<HTMLImageElement> {
  let bitmap: ImageBitmap;

  try {
    bitmap = await createImageBitmap(blob, {
      imageOrientation: "from-image",
    });
  } catch {
    throw new Error("This image format could not be decoded.");
  }

  try {
    const canvas = document.createElement("canvas");

    canvas.width = bitmap.width;
    canvas.height = bitmap.height;

    const context = canvas.getContext("2d");

    if (!context) {
      throw new Error("Unable to initialize image processing.");
    }

    // Draw the orientation-corrected bitmap
    context.drawImage(bitmap, 0, 0);

    const normalizedBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((result) => {
        if (!result) {
          reject(new Error("Unable to normalize image."));
          return;
        }

        resolve(result);
      }, "image/png");
    });

    const url = URL.createObjectURL(normalizedBlob);

    try {
      const image = new Image();

      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = () => reject(
          new Error("Unable to load normalized image.")
        );

        image.src = url;
      });

      return image;
    } finally {
      URL.revokeObjectURL(url);
    }
  } finally {
    bitmap.close();
  }
}

export async function decodeImage(
  file: File
): Promise<HTMLImageElement> {
  const imageBlob = isHEIC(file)
    ? await convertHEIC(file)
    : file;

  return normalizeImage(imageBlob);
}
