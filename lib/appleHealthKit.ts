// lib/appleHealthKit.ts
import { Platform } from "react-native";
import AppleHealthKitOriginal, { HealthKitPermissions } from "react-native-health";

const isSimulator = Platform.OS === "ios" && !AppleHealthKitOriginal.isAvailable;

/**
 * Eğer simülatördeysek, mock HealthKit döndürüyoruz.
 */
const MockHealthKit = {
  initHealthKit: (_options: HealthKitPermissions, callback: (err: string | null) => void) => {
    console.log("[HealthKit] Using MOCK module on iOS Simulator");
    callback(null); // init success
  },

  getStepCount: (_options: any, callback: (err: string | null, result?: any) => void) => {
    console.log("[HealthKit] Returning MOCK step count");
    callback(null, { value: 2345 }); // örnek mock step
  },
};

const AppleHealthKit = isSimulator ? MockHealthKit : AppleHealthKitOriginal;

export { HealthKitPermissions };
export default AppleHealthKit;
