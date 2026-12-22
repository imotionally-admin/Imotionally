export const ANNOUNCEMENT_CONFIG = {
  enabled: process.env.NEXT_PUBLIC_ANNOUNCEMENT_ENABLED !== "false",
  message:
    process.env.NEXT_PUBLIC_ANNOUNCEMENT_TEXT ??
    "Shipping: TBD this week! Use code: IMOTIONALLY10",
  version: process.env.NEXT_PUBLIC_ANNOUNCEMENT_VERSION ?? "1",
};

export const SITE_CONFIG = {
  maintenanceMode: process.env.MAINTENANCE_MODE === "true",
};
