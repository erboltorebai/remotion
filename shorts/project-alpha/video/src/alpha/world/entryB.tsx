// Standalone dev entry for rendering WorldPreviewB stills while other folders are mid-edit:
// npx remotion still src/alpha/world/entryB.tsx WorldPreviewB out.png --frame=N
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WorldPreviewB } from "./PreviewB";
import { TOTAL_FRAMES } from "../timing";

const Root: React.FC = () => (
  <Composition id="WorldPreviewB" component={WorldPreviewB} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
);
registerRoot(Root);
