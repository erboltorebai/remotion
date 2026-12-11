import { Composition, Folder } from "remotion";
import { CharsPreview } from "./petey/chars/Preview";
import { TOTAL_FRAMES } from "./petey/timing";
import { PeteyVideo } from "./petey/Video";
import { WorldPreview } from "./petey/world/Preview";
import { WorldPreviewB } from "./petey/world/PreviewB";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition id="PeteyShort" component={PeteyVideo} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ music: true }} />
      <Composition id="PeteyShortNoMusic" component={PeteyVideo} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} defaultProps={{ music: false }} />
      <Folder name="Previews">
        <Composition id="WorldPreview" component={WorldPreview} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="WorldPreviewB" component={WorldPreviewB} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
        <Composition id="CharsPreview" component={CharsPreview} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
      </Folder>
    </>
  );
};
