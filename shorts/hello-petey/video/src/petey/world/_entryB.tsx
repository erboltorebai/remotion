// Standalone entry for World B previews (so other agents' half-edited files never break this bundle):
// npx remotion bundle src/petey/world/_entryB.tsx --out-dir <dir>; then render WorldPreviewB stills.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WorldPreviewB } from "./PreviewB";

const Root: React.FC = () => (
  <Composition id="WorldPreviewB" component={WorldPreviewB} durationInFrames={1905} fps={30} width={1080} height={1920} />
);
registerRoot(Root);
