import { Config } from "@remotion/cli/config";

// Lets `npx remotion render SanaaDemo out/sanaa-al-dhafra-demo.mp4` work without naming the entry file.
Config.setEntryPoint("./src/index.ts");
Config.setVideoImageFormat("jpeg");
Config.setOverwriteOutput(true);
// The site's own dev server uses port 3000.
Config.setRendererPort(3417);
