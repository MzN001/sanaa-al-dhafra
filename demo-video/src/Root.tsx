import { Composition } from "remotion";
import { DURATION, FPS, H, W } from "./theme";
import { SanaaDemo } from "./SanaaDemo";
import { BRAG_FRAMES, Brag } from "./brag/Brag";

export const Root = () => (
  <>
    <Composition id="SanaaDemo" component={SanaaDemo} durationInFrames={DURATION} fps={FPS} width={W} height={H} />
    <Composition id="Brag" component={Brag} durationInFrames={BRAG_FRAMES} fps={FPS} width={W} height={H} />
  </>
);
