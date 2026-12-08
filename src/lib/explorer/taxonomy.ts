export const TECH_FAMILIES = {
  frontend: {
    label: "Frontend",
    technologies: [
      "React",
      "React Native",
      "Expo",
      "Astro",
      "R/Shiny",
      "Svelte",
    ],
  },
  backend: {
    label: "Backend",
    technologies: ["Hono", "IMAP", "Postgres"],
  },
  "native-apps": {
    label: "Native apps",
    technologies: ["Electrobun", "Swift"],
  },
  systems: {
    label: "Systems",
    technologies: ["Rust", "LLVM", "C", "Go"],
  },
  "ai-models": {
    label: "AI models",
    technologies: ["GGUF", "ONNX", "CoreML"],
  },
  protocols: {
    label: "Protocols",
    technologies: ["Nostr"],
  },
  "build-tools": {
    label: "Build tools",
    technologies: ["unplugin"],
  },
  typescript: {
    label: "TypeScript",
    technologies: ["TypeScript"],
  },
  python: {
    label: "Python",
    technologies: ["Python"],
  },
} as const;

export type TechFamilyId = keyof typeof TECH_FAMILIES;

export const normalizeExplorerKey = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/[/_+.]+/g, "-")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");

const familyByTechnology = new Map<string, TechFamilyId>();

for (const [family, definition] of Object.entries(TECH_FAMILIES) as [
  TechFamilyId,
  (typeof TECH_FAMILIES)[TechFamilyId],
][]) {
  for (const technology of definition.technologies) {
    familyByTechnology.set(normalizeExplorerKey(technology), family);
  }
}

familyByTechnology.set("react-native", "frontend");
familyByTechnology.set("r-shiny", "frontend");

export const techFamilyFor = (technology: string) =>
  familyByTechnology.get(normalizeExplorerKey(technology));

export const techFamiliesFor = (technologies: string[]) => [
  ...new Set(
    technologies
      .map((technology) => techFamilyFor(technology))
      .filter((family): family is TechFamilyId => Boolean(family)),
  ),
];
