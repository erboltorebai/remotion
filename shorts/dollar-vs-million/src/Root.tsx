import { Composition, Folder } from "remotion";
import { DollarVsMillion } from "./DollarVsMillion";
import { Round } from "./Round";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DollarVsMillion"
        component={DollarVsMillion}
        durationInFrames={1095}
        fps={30}
        width={1080}
        height={1920}
      />
      <Folder name="Scenes">
        <Composition
          id="Round"
          component={Round}
          durationInFrames={180}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={{
            round: "ROUND 1",
            category: "🏠 A Home",
            cheapEmoji: "🏚️",
            cheapLabel: "An old house in a tiny Italian village",
            richEmoji: "🏙️",
            richLabel: "A 1-bedroom condo in Manhattan",
            style: { backgroundColor: "#0b0b0f" },
          }}
        />
      </Folder>
    </>
  );
};
