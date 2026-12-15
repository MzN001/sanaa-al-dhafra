import { Composition } from "remotion";
import { DURATION, FPS, H, W } from "./theme";
import { SanaaDemo } from "./SanaaDemo";

export const Root = () => (
  <Composition id="SanaaDemo" component={SanaaDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
);
