import React from "react";
import { Composition } from "remotion";
import { NeonAd } from "./neon/Main";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="NeonAd"
    component={NeonAd}
    durationInFrames={1500}
    fps={60}
    width={1080}
    height={1920}
  />
);
