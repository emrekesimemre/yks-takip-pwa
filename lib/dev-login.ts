export function devLoginEnabled() {
  return process.env.NODE_ENV === "development" &&
    process.env.VERCEL_ENV !== "production" &&
    process.env.ENABLE_DEV_LOGIN === "true";
}

export const devTeachers = [
  { id: "A", name: "Test Öğretmeni A", email: "mentor-a@example.invalid" },
  { id: "B", name: "Test Öğretmeni B", email: "mentor-b@example.invalid" },
] as const;
