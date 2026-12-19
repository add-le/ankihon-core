import { copyFileSync, mkdirSync } from "node:fs";
import { basePath } from "./app/base-path.mjs";

// Kohaku's components load `build/kohaku.css` relative to the <base> tag,
// so the file has to be in public/. Copy it before Next reads public/.
const kohakuCss = new URL(
  "./node_modules/@add-le/ankihon-kohaku/dist/kohaku/kohaku.css",
  import.meta.url
);
mkdirSync(new URL("./public/build/", import.meta.url), { recursive: true });
copyFileSync(kohakuCss, new URL("./public/build/kohaku.css", import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath,
  output: "export",
  images: {
    unoptimized: true,
  },
  webpack: (config, { isServer, webpack }) => {
    if (!isServer) {
      // Stencil's loader reads `import.meta.url`, which webpack replaces with
      // the file:// path of node_modules on the build machine. An empty URL
      // keeps that path out of the bundle; Stencil handles "" as "no URL".
      config.plugins.push(
        new webpack.DefinePlugin({ "import.meta.url": JSON.stringify("") })
      );
    }

    return config;
  },
};

export default nextConfig;
