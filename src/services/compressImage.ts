
const MAX_FILE_SIZE = 2 * 1024 * 1024;

interface CompressionResult {
  blob: Blob;
  width: number;
  height: number;
  quality: number;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error("Image compression failed."));
          return;
        }

        resolve(blob);
      },
      "image/jpeg",
      quality
    );
  });
}

export async function compressImage(
  sourceCanvas: HTMLCanvasElement
): Promise<CompressionResult> {

  let width = sourceCanvas.width;
  let height = sourceCanvas.height;

  const canvas = document.createElement("canvas");
  const context = canvas.getContext("2d");

  if (!context) {
    throw new Error("Unable to create canvas context.");
  }

  while (width >= 200 && height >= 300) {

    canvas.width = width;
    canvas.height = height;

    // Resize the original cropped canvas
    context.drawImage(
      sourceCanvas,
      0,
      0,
      width,
      height
    );

    // Try different JPEG quality levels
    for (let quality = 0.9; quality >= 0.3; quality -= 0.1) {

      const blob = await canvasToBlob(canvas, quality);

      if (blob.size < MAX_FILE_SIZE) {
        return {
          blob,
          width,
          height,
          quality: Number(quality.toFixed(1))
        };
      }
    }

    // If quality reduction isn't enough,
    // reduce image dimensions by 15%
    width = Math.floor(width * 0.85);
    height = Math.floor(height * 0.85);
  }

  throw new Error(
    "Unable to compress image below 2 MB."
  );
}
