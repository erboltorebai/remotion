import { Composition, Folder } from "remotion";
import { CharsPreview } from "./friday/chars/Preview";
import { FridayVideo } from "./friday/Video";
import { WorldPreview } from "./friday/world/Preview";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="FridayShort"
        component={FridayVideo}
        durationInFrames={1275}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: true }}
      />
      <Composition
        id="FridayShortNoMusic"
        component={FridayVideo}
        durationInFrames={1275}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ music: false }}
      />
      <Folder name="Previews">
        <Composition
          id="WorldPreview"
          component={WorldPreview}
          durationInFrames={1275}
          fps={30}
          width={1080}
          height={1920}
        />
        <Composition
          id="CharsPreview"
          component={CharsPreview}
          durationInFrames={1275}
          fps={30}
          width={1080}
          height={1920}
        />
      </Folder>
    </>
  );
};
