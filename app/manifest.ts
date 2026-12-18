import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Master Chat",
    short_name: "Master Chat",
    description: "Minimal group chat",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#f6fafa",
    theme_color: "#0a5c66",
    icons: [
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "maskable",
      },
    ],
  };
}
