// Temporary standalone entry for rendering CharsPreview stills while other
// folders are mid-edit: npx remotion still src/robber/chars/_entry.tsx CharsPreview out.png
import React from "react";
import { Composition, registerRoot } from "remotion";
import { CharsPreview } from "./Preview";

const Root: React.FC = () => (
  <Composition id="CharsPreview" component={CharsPreview} durationInFrames={1785} fps={30} width={1080} height={1920} />
);
registerRoot(Root);
