import { discoverAdditions, shows, type Show } from "./catalog";

const [severance, lastOfUs, , bear, dark] = shows;

export const homePreview = {
  watchNext: [
    { show: severance, network: "Apple TV" },
    { show: lastOfUs, network: "HBO" },
    { show: discoverAdditions[2], network: "Prime Video" },
  ],
  notStarted: [
    { show: bear, network: "FX" },
    { show: dark, network: "Netflix" },
    { show: discoverAdditions[0], network: "Netflix" },
    { show: discoverAdditions[1], network: "FX" },
  ],
} as const;

type HomeCard = { show: Show; network: string };
export type HomePreview = { watchNext: readonly HomeCard[]; notStarted: readonly HomeCard[] };
export const getHomePreview = async () => homePreview;
