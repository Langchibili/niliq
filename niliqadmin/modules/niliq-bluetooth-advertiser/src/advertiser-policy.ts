export const PROVISIONAL_BLUETOOTH_RSSI_THRESHOLD_DBM = -65;
export const BLE_MANUFACTURER_ID = 0x4e51;
export const MAX_ADVERTISING_TOKEN_BYTES = 20;

export function validateBackendSessionToken(sessionToken: string): string {
  const trimmed = sessionToken.trim();
  if (!trimmed) throw new Error("The backend-provided sessionToken is required");
  return trimmed;
}

export function isAdvertiserInRoom(rssi: number): boolean {
  return Number.isFinite(rssi) && rssi >= PROVISIONAL_BLUETOOTH_RSSI_THRESHOLD_DBM;
}

export function validateAdvertisingToken(sessionToken: string): string {
  const trimmed = validateBackendSessionToken(sessionToken);
  const byteLength = new TextEncoder().encode(trimmed).length;
  if (byteLength > MAX_ADVERTISING_TOKEN_BYTES) {
    throw new Error("Session token is too long for the BLE manufacturer payload");
  }
  return trimmed;
}
