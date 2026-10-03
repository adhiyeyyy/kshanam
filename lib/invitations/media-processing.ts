import sharp from "sharp";
import { createHash } from "node:crypto";

export class MediaValidationError extends Error {}

export const IMAGE_LIMIT = 10 * 1024 * 1024;
export const AUDIO_LIMIT = 12 * 1024 * 1024;

// Validate every MPEG Layer III frame. Strip ID3 tags, never forward arbitrary
// browser-declared audio or embedded artwork/metadata to guest delivery.
function mp3(input: Buffer) {
  let offset = 0;
  if (input.subarray(0, 3).toString() === "ID3") {
    if (![2, 3, 4].includes(input[3]) || (input[5] & 0x10) || input.subarray(6, 10).some((b) => b > 127)) throw new MediaValidationError("Invalid MP3 metadata");
    offset = 10 + input.subarray(6, 10).reduce((size, b) => size * 128 + b, 0);
  }
  const start = offset;
  const end = input.subarray(-128, -125).toString() === "TAG" ? input.length - 128 : input.length;
  let frames = 0, duration = 0;
  while (offset < end) {
    const header = input.subarray(offset, offset + 4);
    if (header.length !== 4 || header[0] !== 255 || (header[1] & 0xe0) !== 0xe0 || (header[1] & 6) !== 2) throw new MediaValidationError("Malformed MP3 frame");
    const version = (header[1] >> 3) & 3, rate = (header[2] >> 2) & 3, index = header[2] >> 4;
    if (version === 1 || rate === 3 || index === 0 || index === 15) throw new MediaValidationError("Unsupported MP3 encoding");
    const bitrate = (version === 3 ? [0,32,40,48,56,64,80,96,112,128,160,192,224,256,320] : [0,8,16,24,32,40,48,56,64,80,96,112,128,144,160])[index] * 1000;
    const sampleRate = [44100,48000,32000][rate] / (version === 3 ? 1 : version === 2 ? 2 : 4);
    const length = Math.floor((version === 3 ? 144 : 72) * bitrate / sampleRate) + ((header[2] >> 1) & 1);
    if (offset + length > end) throw new MediaValidationError("Truncated MP3 frame");
    duration += (version === 3 ? 1152 : 576) * 1000 / sampleRate;
    offset += length; frames++;
  }
  if (frames < 2 || duration > 10 * 60 * 1000) throw new MediaValidationError("Use an MP3 track under 10 minutes");
  return { buffer: input.subarray(start, end), duration: Math.ceil(duration) };
}

export async function processMedia(file: File, kind: "image" | "audio") {
  try {
    if (!file.size || file.size > (kind === "image" ? IMAGE_LIMIT : AUDIO_LIMIT)) throw new MediaValidationError(kind === "image" ? "Images must be at most 10 MiB" : "Audio must be at most 12 MiB");
    const input = Buffer.from(await file.arrayBuffer());
    let buffer: Buffer, width: number | null = null, height: number | null = null, duration: number | null = null;
    if (kind === "image") {
      const formats = { jpeg: { mime: "image/jpeg", extensions: ["jpg", "jpeg"] }, png: { mime: "image/png", extensions: ["png"] }, webp: { mime: "image/webp", extensions: ["webp"] } };
      const pipeline = sharp(input, { limitInputPixels: 40_000_000, failOn: "warning" });
      const metadata = await pipeline.metadata();
      const format = formats[metadata.format as keyof typeof formats];
      if (!format || file.type !== format.mime || !format.extensions.includes(file.name.split(".").at(-1)!.toLowerCase()) || (metadata.pages ?? 1) !== 1) throw new MediaValidationError("Use a valid JPEG, PNG or static WebP with matching extension and MIME");
      const output = await pipeline.rotate().resize({ width: 1600, height: 1600, fit: "inside", withoutEnlargement: true }).webp({ quality: 82 }).toBuffer({ resolveWithObject: true });
      buffer = output.data; width = output.info.width; height = output.info.height;
    } else {
      if (!/\.mp3$/i.test(file.name) || file.type !== "audio/mpeg") throw new MediaValidationError("Use MP3 audio with audio/mpeg MIME");
      ({ buffer, duration } = mp3(input));
    }
    return { buffer, kind, mime: kind === "image" ? "image/webp" : "audio/mpeg", bytes: buffer.length, width, height, duration, checksum: createHash("sha256").update(buffer).digest("hex") };
  } catch (error) {
    if (error instanceof MediaValidationError) throw error;
    throw new MediaValidationError("Malformed or unsupported media file");
  }
}
