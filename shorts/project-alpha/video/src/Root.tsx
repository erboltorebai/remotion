import { Composition, Folder } from "remotion";
import { CharsPreview } from "./alpha/chars/Preview";
import { InsertsPreview } from "./alpha/InsertsPreview";
import { TOTAL_FRAMES } from "./alpha/timing";
import { AlphaVideo } from "./alpha/Video";
import { WorldPreview } from "./alpha/world/Preview";
import { WorldPreviewB } from "./alpha/world/PreviewB";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="AlphaShort"
        component={AlphaVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: true }}
      />
      <Composition
        id="AlphaShortNoMusic"
        component={AlphaVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: false }}
      />
      <Folder name="Previews">
        <Composition
          id="InsertsPreview"
          component={InsertsPreview}
          durationInFrames={600}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="WorldPreview"
          component={WorldPreview}
          durationInFrames={TOTAL_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="WorldPreviewB"
          component={WorldPreviewB}
          durationInFrames={TOTAL_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="CharsPreview"
          component={CharsPreview}
          durationInFrames={TOTAL_FRAMES}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
    </>
  );
};
