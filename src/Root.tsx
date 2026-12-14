import React from "react";
import { Composition } from "remotion";
import { BridgeShort, BRIDGE_FRAMES } from "./videos/bridge/Bridge";
import { GuardianShort, GUARDIAN_FRAMES } from "./videos/el-guardian/Guardian";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="BridgeShort"
        component={BridgeShort}
        durationInFrames={BRIDGE_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="GuardianShort"
        component={GuardianShort}
        durationInFrames={GUARDIAN_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
    </>
  );
};
