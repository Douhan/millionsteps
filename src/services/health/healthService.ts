// services/iosHealthService.ts
import AppleHealthKit, { HealthKitPermissions } from "../../../lib/appleHealthKit";

const permissions = {
  permissions: {
    read: ["StepCount"],
  },
} as HealthKitPermissions;

export const initializeHealthKit = (): Promise<void> => {
  return new Promise((resolve, reject) => {
    AppleHealthKit.initHealthKit(permissions, (err) => {
      if (err) {
        console.log("[HealthKit] init error:", err);
        return reject(new Error(err));
      }

      resolve();
    });
  });
};

export const getTodaySteps = (): Promise<number> => {
  return new Promise((resolve, reject) => {
    AppleHealthKit.getStepCount({ date: new Date().toISOString() }, (err, result) => {
      if (err) return reject(err);
      resolve(result?.value ?? 0);
    });
  });
};
