
export function cropImage(
    image: HTMLImageElement,
    targetWidth = 800,
    targetHeight = 1200
  ): HTMLCanvasElement {
  
    console.log("Image dimensions:", {
      width: image.naturalWidth,
      height: image.naturalHeight,
      complete: image.complete,
    });
  
    if (!image.complete || image.naturalWidth === 0) {
      throw new Error("Image has not loaded correctly.");
    }
  
    const sourceWidth = image.naturalWidth;
    const sourceHeight = image.naturalHeight;
  
    const targetRatio = targetWidth / targetHeight;
    const sourceRatio = sourceWidth / sourceHeight;
  
    let cropWidth: number;
    let cropHeight: number;
    let startX: number;
    let startY: number;
  
    if (sourceRatio > targetRatio) {
      cropHeight = sourceHeight;
      cropWidth = sourceHeight * targetRatio;
  
      startX = (sourceWidth - cropWidth) / 2;
      startY = 0;
    } else {
      cropWidth = sourceWidth;
      cropHeight = sourceWidth / targetRatio;
  
      startX = 0;
      startY = (sourceHeight - cropHeight) / 2;
    }
  
    const canvas = document.createElement("canvas");
  
    canvas.width = targetWidth;
    canvas.height = targetHeight;
  
    const context = canvas.getContext("2d");
  
    if (!context) {
      throw new Error("Canvas context unavailable.");
    }
  
    context.drawImage(
      image,
      startX,
      startY,
      cropWidth,
      cropHeight,
      0,
      0,
      targetWidth,
      targetHeight
    );
  
    console.log("Canvas dimensions:", canvas.width, canvas.height);
  
    // Debug: verify canvas contains image pixels
    const pixels = context.getImageData(0, 0, 1, 1).data;
  
    console.log("First pixel RGBA:", [...pixels]);
  
    return canvas;
  }
  