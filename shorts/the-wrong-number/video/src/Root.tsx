import { Composition, Folder } from "remotion";
import { CharsPreview } from "./wrong/chars/Preview";
import { TOTAL_FRAMES } from "./wrong/timing";
import { WrongVideo } from "./wrong/Video";
import { WorldPreview } from "./wrong/world/Preview";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="WrongShort"
        component={WrongVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: true }}
      />
      <Composition
        id="WrongShortNoMusic"
        component={WrongVideo}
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
