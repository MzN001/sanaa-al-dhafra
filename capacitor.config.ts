// Capacitor config. Packages are intentionally NOT installed in this pass;
// the type is kept loose so this file compiles without @capacitor/cli.
// When Capacitor is added: `import type { CapacitorConfig } from "@capacitor/cli";`
type LooseCapacitorConfig = {
  appId: string;
  appName: string;
  webDir: string;
  [key: string]: unknown;
};

const config: LooseCapacitorConfig = {
  appId: "ae.tatweer.sanaa",
  appName: "Sanaa Al Dhafra",
  webDir: "out",
  backgroundColor: "#F3EEE3",
  android: { allowMixedContent: false },
  server: { androidScheme: "https" },
};

export default config;
