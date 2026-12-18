/** Parts of the app the user can color separately. */
export const THEME_PARTS = {
  accent: { label: "Accent", hint: "Buttons, links, logo" },
  sidebar: { label: "Sidebar", hint: "Chat list on the left" },
  chat: { label: "Chat", hint: "Conversation background" },
  details: { label: "Details", hint: "Column on the right" },
  myBubble: { label: "My messages", hint: "Your bubbles" },
  theirBubble: { label: "Their messages", hint: "Everyone else's bubbles" },
} as const;

export type ThemePart = keyof typeof THEME_PARTS;

/** One `#rrggbb` color per part. */
export type ThemeColors = Record<ThemePart, string>;

export const DEFAULT_THEME: ThemeColors = {
  accent: "#0f766e",
  sidebar: "#f8f9fa",
  chat: "#ffffff",
  details: "#f8f9fa",
  myBubble: "#18181b",
  theirBubble: "#f2f4f7",
};

/** Ready-made themes, each matched across every part. */
export const THEME_PRESETS: { id: string; name: string; colors: ThemeColors }[] = [
  { id: "default", name: "Default", colors: DEFAULT_THEME },
  {
    id: "midnight",
    name: "Midnight",
    colors: { accent: "#7c9cff", sidebar: "#141824", chat: "#1b2030", details: "#141824", myBubble: "#4f6bed", theirBubble: "#2a3146" },
  },
  {
    id: "rose",
    name: "Rose",
    colors: { accent: "#c0396b", sidebar: "#fbeff3", chat: "#fffafb", details: "#fbeff3", myBubble: "#c0396b", theirBubble: "#f6e1e8" },
  },
  {
    id: "forest",
    name: "Forest",
    colors: { accent: "#2f7a4b", sidebar: "#eef4ee", chat: "#fbfdfb", details: "#eef4ee", myBubble: "#2f7a4b", theirBubble: "#e1ece2" },
  },
  {
    id: "sunset",
    name: "Sunset",
    colors: { accent: "#d9622b", sidebar: "#fff3e8", chat: "#fffaf5", details: "#fff3e8", myBubble: "#e0703a", theirBubble: "#fbe5d3" },
  },
  {
    id: "lavender",
    name: "Lavender",
    colors: { accent: "#7653c8", sidebar: "#f3effc", chat: "#fcfbff", details: "#f3effc", myBubble: "#7653c8", theirBubble: "#e9e2f8" },
  },
  {
    id: "graphite",
    name: "Graphite",
    colors: { accent: "#3dd6c6", sidebar: "#18191b", chat: "#202225", details: "#18191b", myBubble: "#1f9e92", theirBubble: "#2e3135" },
  },
];

/** localStorage key; the theme is per browser. */
export const THEME_STORAGE_KEY = "master-chat-theme";
