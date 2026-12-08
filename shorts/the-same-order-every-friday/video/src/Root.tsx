import { Composition, Folder } from "remotion";
import { CharsPreview } from "./friday/chars/Preview";
import { WorldPreview } from "./friday/world/Preview";

export const RemotionRoot: React.FC = () => {
  return (
    <>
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
