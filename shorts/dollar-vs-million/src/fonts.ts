import { loadFont } from "@remotion/fonts";
import { staticFile } from "remotion";

export const anton = "Anton";
export const inter = "Inter";

loadFont({
  family: anton,
  url: staticFile("fonts/Anton.woff2"),
  weight: "400",
});

// Variable font: one file covers weights 100–900
loadFont({
  family: inter,
  url: staticFile("fonts/Inter.woff2"),
  weight: "100 900",
});
