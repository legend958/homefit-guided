import { loadProfile, saveProfile } from "@/utils/storage.js";
import type { Units } from "./bmi";

export interface UserProfile {
  name: string;
  photo: string | null;
  age: number | null;
  height: number | null; // canonical cm
  weight: number | null; // canonical kg
  units: Units;
  goal: string;
}

export function getUserProfile(): UserProfile {
  const raw = loadProfile() as Partial<UserProfile>;
  return {
    name: typeof raw.name === "string" ? raw.name : "",
    photo: typeof raw.photo === "string" && raw.photo.startsWith("data:image/") ? raw.photo : null,
    age: typeof raw.age === "number" && raw.age > 0 ? raw.age : null,
    height: typeof raw.height === "number" && raw.height > 0 ? raw.height : null,
    weight: typeof raw.weight === "number" && raw.weight > 0 ? raw.weight : null,
    units: raw.units === "imperial" ? "imperial" : "metric",
    goal: typeof raw.goal === "string" ? raw.goal : "",
  };
}

export function saveUserProfile(profile: Partial<UserProfile>): UserProfile {
  return saveProfile(profile) as UserProfile;
}

/** Downscale an uploaded image to a compact square data URL so it fits in localStorage. */
export function resizeProfileImage(file: File, maxSide = 256): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read the selected image."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Could not decode the selected image."));
      img.onload = () => {
        const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Image editing is unavailable."));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.8));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
