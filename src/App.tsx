
import { useRef, useState } from "react";
import { decodeImage } from "./services/imageDecoder";
import {
  Upload,
  Image as ImageIcon,
  Crop,
  Download,
  ShieldCheck,
  X,
  Loader2,
} from "lucide-react";

import { cropImage } from "./services/cropImage";
import { compressImage } from "./services/compressImage";

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);

  const [processedBlob, setProcessedBlob] = useState<Blob | null>(null);

  const [imageInfo, setImageInfo] = useState<{
    width: number;
    height: number;
    size: number;
    quality: number;
  } | null>(null);

  const [status, setStatus] = useState("");

  // Upload and process image
  const handleFile = async (file?: File) => {
    if (!file) return;
  
    // Validate file type
    const isSupported =
      file.type.startsWith("image/") ||
      /\.(heic|heif)$/i.test(file.name);
  
    if (!isSupported) {
      setStatus("Please upload a valid image.");
      return;
    }

    // Maximum input size: 25 MB
const MAX_INPUT_SIZE = 25 * 1024 * 1024;

if (file.size > MAX_INPUT_SIZE) {
  setStatus("Image must be smaller than 25 MB.");
  return;
}
  
    try {
      setIsProcessing(true);
      setProcessedBlob(null);
      setImageInfo(null);
      setStatus("Decoding image...");
  
      // Step 1: Decode image or convert HEIC to JPEG
      const image = await decodeImage(file);
  
      console.log("Decoded image:", image);

const testCanvas = document.createElement("canvas");

testCanvas.width = image.naturalWidth;
testCanvas.height = image.naturalHeight;

const testContext = testCanvas.getContext("2d");

if (!testContext) {
  throw new Error("Canvas context unavailable");
}

testContext.drawImage(image, 0, 0);

const testBlob = await new Promise<Blob>((resolve, reject) => {
  testCanvas.toBlob((blob) => {
    if (blob) resolve(blob);
    else reject(new Error("Debug image encoding failed"));
  }, "image/jpeg", 0.9);
});

console.log("Debug image size:", testBlob.size);
      setStatus("Cropping image...");
  
      // Step 2: Crop image to 4:6 aspect ratio
      const croppedCanvas = cropImage(image);
  
      setStatus("Compressing image...");
  
      // Step 3: Compress image below 2 MB
      const result = await compressImage(croppedCanvas);
  
      // Step 4: Validate final file size
      if (result.blob.size >= 2 * 1024 * 1024) {
        throw new Error("Processed image exceeds the 2 MB limit.");
      }
  
      // Step 5: Store processed image
      setProcessedBlob(result.blob);
  
      setImageInfo({
        width: result.width,
        height: result.height,
        size: result.blob.size,
        quality: result.quality,
      });
  
      // Step 6: Generate processed image preview
      const previewURL = URL.createObjectURL(result.blob);
  
      setPreview((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous);
        }
  
        return previewURL;
      });
  
      setSelectedFile(file);
  
      setStatus("Image processed successfully!");
  
    } catch (error) {
      console.error("Image processing error:", error);
  
      setProcessedBlob(null);
      setImageInfo(null);
      setSelectedFile(null);
  
      setPreview((previous) => {
        if (previous) {
          URL.revokeObjectURL(previous);
        }
  
        return null;
      });
  
      setStatus(
        error instanceof Error
          ? error.message
          : "Something went wrong while processing the image."
      );
  
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
  
    } finally {
      setIsProcessing(false);
    }
  };

  // Download processed image
  const handleDownload = () => {
    if (!processedBlob) return;

    const url = URL.createObjectURL(processedBlob);

    const link = document.createElement("a");

    link.href = url;
    link.download = "snapcrop-image.jpg";

    document.body.appendChild(link);
    link.click();
    link.remove();

    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  // Handle drag and drop
  const handleDrop = (event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();

    setIsDragging(false);

    if (isProcessing) return;

    handleFile(event.dataTransfer.files[0]);
  };

  // Remove uploaded image
  const removeImage = () => {
    if (isProcessing) return;

    if (preview) {
      URL.revokeObjectURL(preview);
    }

    setPreview(null);
    setSelectedFile(null);
    setProcessedBlob(null);
    setImageInfo(null);
    setStatus("");

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  return (
    <main className="min-h-screen bg-[#0c0d10] text-white px-5 py-10">

      <div className="max-w-4xl mx-auto">

        {/* Navbar */}
        <nav className="flex justify-between items-center mb-20">

          <h1 className="text-2xl font-bold tracking-tight">
            snapcrop<span className="text-violet-500">.</span>
          </h1>

          <div className="flex items-center gap-2 text-sm text-gray-400">
            <ShieldCheck size={17} className="text-green-400" />
            100% Private
          </div>

        </nav>

        {/* Hero */}
        <section className="text-center mb-12">

          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-violet-500/30 bg-violet-500/10 text-violet-300 text-xs mb-6">
            <ImageIcon size={14} />
            PHOTO OPTIMIZATION TOOL
          </div>

          <h2 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
            Your photos.
            <br />
            <span className="text-violet-400">
              Perfectly sized.
            </span>
          </h2>

          <p className="text-gray-400 mt-5 max-w-lg mx-auto leading-relaxed">
            Automatically crop and compress your photos
            into a perfect 4:6 portrait without losing
            unnecessary quality.
          </p>

        </section>

        {/* Upload Section */}
        <section className="max-w-2xl mx-auto">

          <div
            onDragOver={(event) => {
              event.preventDefault();

              if (!isProcessing) {
                setIsDragging(true);
              }
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            onClick={() => {
              if (!selectedFile && !isProcessing) {
                fileInputRef.current?.click();
              }
            }}
            className={`
              relative border-2 border-dashed rounded-2xl
              p-10 md:p-16 text-center
              transition-all duration-200
              ${!selectedFile && !isProcessing ? "cursor-pointer" : ""}
              ${
                isDragging
                  ? "border-violet-400 bg-violet-500/10"
                  : "border-white/15 bg-white/[0.02] hover:border-violet-500/50"
              }
            `}
          >

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
              className="hidden"
              disabled={isProcessing}
              onChange={(event) =>
                handleFile(event.target.files?.[0])
              }
            />

            {!preview ? (
              <>
                <div className="w-16 h-16 rounded-2xl bg-violet-500/10 flex items-center justify-center mx-auto mb-5">
                  <Upload size={28} className="text-violet-400" />
                </div>

                <h3 className="text-lg font-semibold">
                  Drop your photo here
                </h3>

                <p className="text-gray-500 text-sm mt-2">
                  or click to browse files
                </p>

                <div className="flex justify-center flex-wrap gap-2 mt-7">
                  {["JPG", "PNG", "WEBP", "HEIC"].map((format) => (
                    <span
                      key={format}
                      className="text-xs text-gray-400 bg-white/5 px-3 py-1 rounded-md"
                    >
                      {format}
                    </span>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center">

                <div className="relative">

                  <img
                    src={preview}
                    alt="Processed image preview"
                    className="max-h-72 max-w-full rounded-xl object-contain"
                  />

                  <button
                    onClick={(event) => {
                      event.stopPropagation();
                      removeImage();
                    }}
                    disabled={isProcessing}
                    className="absolute -top-3 -right-3 bg-red-500 p-2 rounded-full disabled:opacity-40"
                  >
                    <X size={16} />
                  </button>

                </div>

                <p className="mt-5 font-medium">
                  {selectedFile?.name}
                </p>

                <p className="text-gray-500 text-sm mt-1">
                  Original size:{" "}
                  {selectedFile
                    ? (selectedFile.size / 1024 / 1024).toFixed(2)
                    : "0.00"} MB
                </p>

              </div>
            )}

          </div>

          {/* Processing Status */}
          {status && (
            <div className="flex justify-center items-center gap-2 mt-5 text-sm text-gray-400">

              {isProcessing && (
                <Loader2 size={16} className="animate-spin text-violet-400" />
              )}

              <p>{status}</p>

            </div>
          )}

          {/* Processed Image Information */}
          {imageInfo && (
            <div className="mt-6 bg-white/[0.04] border border-white/10 rounded-xl p-5">

              <div className="flex justify-between items-center mb-4">

                <h3 className="font-semibold">
                  Processed Image
                </h3>

                <span className="text-green-400 text-xs">
                  Under 2 MB
                </span>

              </div>

              <div className="grid grid-cols-3 gap-3 text-center">

                <div>
                  <p className="text-gray-500 text-xs">
                    Dimensions
                  </p>

                  <p className="font-medium text-sm mt-1">
                    {imageInfo.width} × {imageInfo.height}
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 text-xs">
                    File size
                  </p>

                  <p className="font-medium text-sm mt-1">
                    {(imageInfo.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>

                <div>
                  <p className="text-gray-500 text-xs">
                    JPEG quality
                  </p>

                  <p className="font-medium text-sm mt-1">
                    {(imageInfo.quality * 100).toFixed(0)}%
                  </p>
                </div>

              </div>

              <button
                onClick={handleDownload}
                disabled={!processedBlob || isProcessing}
                className="w-full mt-6 bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-white font-semibold py-3 rounded-lg flex items-center justify-center gap-2 transition"
              >
                <Download size={18} />
                Download Image
              </button>

            </div>
          )}

          {/* Processing Information */}
          <div className="grid grid-cols-3 gap-3 mt-6">

            <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4 text-center">
              <Crop className="mx-auto text-violet-400 mb-2" size={20} />

              <p className="text-sm font-medium">
                4:6 Crop
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Portrait ratio
              </p>
            </div>

            <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4 text-center">
              <ImageIcon className="mx-auto text-violet-400 mb-2" size={20} />

              <p className="text-sm font-medium">
                Smart Resize
              </p>

              <p className="text-xs text-gray-500 mt-1">
                Optimized pixels
              </p>
            </div>

            <div className="bg-white/[0.04] border border-white/10 rounded-xl p-4 text-center">
              <Download className="mx-auto text-violet-400 mb-2" size={20} />

              <p className="text-sm font-medium">
                Under 2 MB
              </p>

              <p className="text-xs text-gray-500 mt-1">
                JPEG output
              </p>
            </div>

          </div>

          <p className="text-center text-gray-600 text-xs mt-8">
            Your images never leave your device.
          </p>

        </section>

      </div>
    </main>
  );
}

export default App;
