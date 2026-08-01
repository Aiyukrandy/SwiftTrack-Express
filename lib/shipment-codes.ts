/**
 * Pure utility functions for generating barcode/QR code strings.
 * Safe to import from client components (no server dependencies).
 */

export function generateBarcode(trackingNumber: string): string {
  return trackingNumber
    .split('')
    .map((char) => String(char.charCodeAt(0)).padStart(3, '0'))
    .join('');
}

export function generateQrCode(trackingNumber: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://swifttrack.express';
  return `${baseUrl}/track?number=${trackingNumber}`;
}
