import type { MetadataRoute } from "next";
import { basePath } from "./base-path.mjs";

export default function manifest(): MetadataRoute.Manifest {
  return {
    short_name: "Ankihon",
    name: "Ankihon: Master Japanese, One Flashcard at a Time!",
    icons: [
      {
        src: `${basePath}/images/icons-192.png`,
        type: "image/png",
        sizes: "192x192",
      },
      {
        src: `${basePath}/images/icons-512.png`,
        type: "image/png",
        sizes: "512x512",
      },
    ],
    id: `${basePath}/`,
    start_url: `${basePath}/main/learn`,
    background_color: "#E3DED2",
    display: "standalone",
    scope: `${basePath}/`,
    theme_color: "#E3DED2",
    shortcuts: [
      {
        name: "Add a card",
        short_name: "Add",
        url: `${basePath}/main/card`,
        icons: [
          {
            src: `${basePath}/images/plus.png`,
            type: "image/png",
            sizes: "192x192",
          },
        ],
      },
      {
        name: "Learn",
        short_name: "Learn",
        url: `${basePath}/main/learn`,
        icons: [
          {
            src: `${basePath}/images/icons-192.png`,
            type: "image/png",
            sizes: "192x192",
          },
        ],
      },
    ],
    description: "Master Japanese, One Flashcard at a Time!",
    screenshots: [],
  };
}
