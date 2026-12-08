import { Track } from "remotion";
import { Hook } from "./Hook";
import { Outro } from "./Outro";
import { Round } from "./Round";

export const DollarVsMillion = () => {
  return (
    <Track name="Scenes">
      <Hook
        name="Hook"
        durationInFrames={90}
        style={{
          backgroundColor: "#0b0b0f",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      />
      <Round
        name="Round 1 – Home"
        from={90}
        durationInFrames={180}
        round="ROUND 1"
        category="🏠 A Home"
        cheapEmoji="🏚️"
        cheapLabel="An old house in a tiny Italian village"
        richEmoji="🏙️"
        richLabel="A 1-bedroom condo in Manhattan"
        style={{ backgroundColor: "#0b0b0f" }}
      />
      <Round
        name="Round 2 – Car"
        from={270}
        durationInFrames={180}
        round="ROUND 2"
        category="🚗 A Car"
        cheapEmoji="🌲"
        cheapLabel="A car air freshener"
        richEmoji="🏎️"
        richLabel="TWO Lamborghinis"
        style={{ backgroundColor: "#0b0b0f" }}
      />
      <Round
        name="Round 3 – Food"
        from={450}
        durationInFrames={180}
        round="ROUND 3"
        category="🍔 Food"
        cheapEmoji="🍜"
        cheapLabel="A pack of instant ramen"
        richEmoji="🍽️"
        richLabel="Eating out every day for 45 years"
        style={{ backgroundColor: "#0b0b0f" }}
      />
      <Round
        name="Round 4 – Vacation"
        from={630}
        durationInFrames={180}
        round="ROUND 4"
        category="🌴 Vacation"
        cheapEmoji="🖼️"
        cheapLabel="A postcard of the beach"
        richEmoji="🛥️"
        richLabel="A week on a superyacht"
        style={{ backgroundColor: "#0b0b0f" }}
      />
      <Round
        name="Round 5 – Your time"
        from={810}
        durationInFrames={180}
        round="FINAL ROUND"
        category="⏰ Your Time"
        cheapEmoji="⏱️"
        cheapLabel="8 minutes of work at minimum wage"
        richEmoji="👴"
        richLabel="66 YEARS of full-time work"
        style={{ backgroundColor: "#0b0b0f" }}
      />
      <Outro
        name="Outro"
        from={990}
        durationInFrames={105}
        style={{
          backgroundColor: "#0b0b0f",
          flexDirection: "column",
          justifyContent: "center",
          alignItems: "center",
        }}
      />
    </Track>
  );
};
