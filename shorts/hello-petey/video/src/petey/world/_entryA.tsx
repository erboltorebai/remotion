// Standalone entry for World A previews (never imports other agents' files):
// npx remotion bundle src/petey/world/_entryA.tsx --out-dir <dir>; npx remotion still <dir> WorldPreview out.png --frame=N
import React from "react";
import { Composition, registerRoot } from "remotion";
import { WorldPreview } from "./Preview";

const Root: React.FC = () => (
  <Composition id="WorldPreview" component={WorldPreview} durationInFrames={1905} fps={30} width={1080} height={1920} />
);
registerRoot(Root);
