import { createCanvas, loadImage } from 'canvas';

// Utility functions for steganography
function bytesFromString(s) {
  return new TextEncoder().encode(s);
}

function stringFromBytes(b) {
  return new TextDecoder().decode(b);
}

function uint32ToBytes(n) {
  return [(n >> 24) & 255, (n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function bytesToUint32(arr) {
  return (arr[0] << 24) | (arr[1] << 16) | (arr[2] << 8) | arr[3];
}

// Generate a colorful image with embedded text
export async function generateSteganographicImage(text, width = 800, height = 800) {
  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  
  // Create colorful gradient background
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, '#3b82f6'); // blue
  gradient.addColorStop(0.5, '#9333ea'); // purple
  gradient.addColorStop(1, '#f59e0b'); // orange
  
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  
  // Add random decorative circles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.15)';
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.arc(
      Math.random() * width,
      Math.random() * height,
      Math.random() * 60,
      0,
      Math.PI * 2
    );
    ctx.fill();
  }
  
  // Get image data for steganography
  const imageData = ctx.getImageData(0, 0, width, height);
  const data = imageData.data;
  
  // Prepare text for embedding
  const payloadBytes = bytesFromString(text);
  const header = uint32ToBytes(payloadBytes.length);
  const allBytes = new Uint8Array(4 + payloadBytes.length);
  allBytes.set(header, 0);
  allBytes.set(payloadBytes, 4);
  
  // Convert to bits
  const bits = [];
  for (let b of allBytes) {
    for (let i = 7; i >= 0; i--) {
      bits.push((b >> i) & 1);
    }
  }
  
  // Check capacity
  const capacity = width * height * 3; // RGB channels only
  if (bits.length > capacity) {
    throw new Error('Text too large for image capacity');
  }
  
  // Embed bits in LSB of RGB channels
  let bitIndex = 0;
  for (let px = 0; px < data.length && bitIndex < bits.length; px += 4) {
    // Red channel
    data[px] = (data[px] & ~1) | bits[bitIndex++];
    if (bitIndex < bits.length) {
      // Green channel
      data[px + 1] = (data[px + 1] & ~1) | bits[bitIndex++];
    }
    if (bitIndex < bits.length) {
      // Blue channel
      data[px + 2] = (data[px + 2] & ~1) | bits[bitIndex++];
    }
    // Skip alpha channel
  }
  
  // Put modified image data back
  ctx.putImageData(imageData, 0, 0);
  
  return canvas.toBuffer('image/png');
}

// Extract text from steganographic image
export async function extractFromSteganographicImage(imageBuffer) {
  const image = await loadImage(imageBuffer);
  const canvas = createCanvas(image.width, image.height);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(image, 0, 0);
  
  const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imageData.data;
  
  // Extract bits from LSB of RGB channels
  const bits = [];
  for (let i = 0; i < data.length; i += 4) {
    bits.push(data[i] & 1);     // Red
    bits.push(data[i + 1] & 1); // Green
    bits.push(data[i + 2] & 1); // Blue
    // Skip alpha
  }
  
  if (bits.length < 32) {
    return '';
  }
  
  // Extract length (first 32 bits)
  const lenBytes = new Uint8Array(4);
  for (let i = 0; i < 4; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | bits[i * 8 + j];
    }
    lenBytes[i] = b;
  }
  
  const length = bytesToUint32(lenBytes);
  
  // Extract payload
  const payloadBits = bits.slice(32, 32 + length * 8);
  const output = new Uint8Array(length);
  
  for (let i = 0; i < length; i++) {
    let b = 0;
    for (let j = 0; j < 8; j++) {
      b = (b << 1) | payloadBits[i * 8 + j];
    }
    output[i] = b;
  }
  
  return stringFromBytes(output);
}

// Generate two steganographic images from a token (split in half)
export async function generateSplitSteganographicImages(token) {
  const halfLength = Math.ceil(token.length / 2);
  const part1 = token.substring(0, halfLength);
  const part2 = token.substring(halfLength);
  
  const image1 = await generateSteganographicImage(part1);
  const image2 = await generateSteganographicImage(part2);
  
  return {
    part1,
    part2,
    image1,
    image2
  };
}
