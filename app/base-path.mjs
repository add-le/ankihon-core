// GitHub Pages serves the app from https://add-le.github.io/ankihon-core/.
// `bun dev` serves it from the root.
export const basePath =
  process.env.NODE_ENV === "development" ? "" : "/ankihon-core";
