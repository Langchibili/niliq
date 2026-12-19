import { requireNativeModule } from "expo-modules-core";
import { validateAdvertisingToken } from "./advertiser-policy";

type NiliqBluetoothAdvertiserNative = {
  startAdvertising(sessionToken: string, keepScreenAwake: boolean): Promise<void>;
  stopAdvertising(): Promise<void>;
};

const nativeModule = requireNativeModule<NiliqBluetoothAdvertiserNative>("NiliqBluetoothAdvertiser");

export function startAdvertising(sessionToken: string, keepScreenAwake = true): Promise<void> {
  const validatedToken = validateAdvertisingToken(sessionToken);
  return nativeModule.startAdvertising(validatedToken, keepScreenAwake);
}

export function stopAdvertising(): Promise<void> {
  return nativeModule.stopAdvertising();
}
