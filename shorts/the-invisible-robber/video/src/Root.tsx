import { Composition, Folder } from "remotion";
import { CharsPreview } from "./robber/chars/Preview";
import { TOTAL_FRAMES } from "./robber/timing";
import { RobberVideo } from "./robber/Video";
import { WorldPreview } from "./robber/world/Preview";
import { WorldPreviewB } from "./robber/world/PreviewB";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="RobberShort"
        component={RobberVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: true }}
      />
      <Composition
        id="RobberShortNoMusic"
        component={RobberVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: false }}
      />
      <Folder name="Previews">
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
