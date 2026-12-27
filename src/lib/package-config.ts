export type PackageConfig = {
  sectionOrder: Array<"reading" | "listening">;
  sectionDurationsMinutes: { reading: number; listening: number };
  pointsPerQuestion: number;
  passingScore: number;
};

/** Section order, durations, points, and pass mark live in package config — never hardcode exam rules. */
export const DEFAULT_PACKAGE_CONFIG: PackageConfig = {
  sectionOrder: ["reading", "listening"],
  sectionDurationsMinutes: { reading: 25, listening: 25 },
  pointsPerQuestion: 2.5,
  passingScore: 80,
};
