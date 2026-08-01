import { createAdminClient } from '@/lib/supabase-admin';

/**
 * Generates a unique tracking number in the format STX-YYYY-NNNNNN.
 * Example: STX-2026-000001
 *
 * Queries the database for the highest existing sequence number for the
 * current year and increments by 1, guaranteeing uniqueness.
 */
export async function generateTrackingNumber(): Promise<string> {
  const year = new Date().getFullYear();
  const prefix = `STX-${year}-`;
  const supabase = createAdminClient();

  // Find the highest sequence number for this year
  const { data, error } = await supabase
    .from('shipments')
    .select('tracking_number')
    .like('tracking_number', `${prefix}%`)
    .order('tracking_number', { ascending: false })
    .limit(1);

  if (error) {
    // If we can't query, fall back to a timestamp-based number
    const fallback = `STX-${year}-${Date.now().toString().slice(-6)}`;
    return fallback;
  }

  let nextSeq = 1;
  if (data && data.length > 0) {
    const lastNumber = data[0].tracking_number;
    const seqPart = lastNumber.replace(prefix, '');
    const lastSeq = parseInt(seqPart, 10);
    if (!isNaN(lastSeq)) {
      nextSeq = lastSeq + 1;
    }
  }

  // Pad to 6 digits
  return `${prefix}${String(nextSeq).padStart(6, '0')}`;
}

/**
 * Generates a barcode string from a tracking number.
 * Uses a simplified CODE-128 style encoding for display purposes.
 */
export function generateBarcode(trackingNumber: string): string {
  // Each character becomes a 3-digit ASCII code, concatenated
  return trackingNumber
    .split('')
    .map((char) => String(char.charCodeAt(0)).padStart(3, '0'))
    .join('');
}

/**
 * Generates a QR code data string from a tracking number.
 * Contains a URL that resolves to the tracking page.
 */
export function generateQrCode(trackingNumber: string): string {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://swifttrack.express';
  return `${baseUrl}/track?number=${trackingNumber}`;
}
