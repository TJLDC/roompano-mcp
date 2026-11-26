#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { readFileSync } from "node:fs";

const { version } = JSON.parse(readFileSync(new URL("./package.json", import.meta.url)));
const capabilities = {
  furnish: {
    id: "meubler", labels: { en: "Furnish", fr: "Meubler" }, maxPhotos: 1,
    guidance: {
      en: "Shoot a level wide view from a doorway or corner. Leave walls, windows and floor edges visible. Check furniture scale and door clearance.",
      fr: "Prenez une vue large et horizontale depuis la porte ou un angle. Gardez les murs, les fenêtres et les bords du sol visibles. Vérifiez l’échelle des meubles et le dégagement des portes.",
    },
  },
  restyle: {
    id: "redecorer", labels: { en: "Restyle", fr: "Redécorer" }, maxPhotos: 1,
    guidance: {
      en: "Frame the full area to restyle in even light. Check that fixed features remain faithful to the property.",
      fr: "Cadrez toute la zone à redécorer sous une lumière homogène. Vérifiez que les éléments fixes restent fidèles au bien.",
    },
  },
  declutter: {
    id: "desencombrer", labels: { en: "Declutter", fr: "Désencombrer" }, maxPhotos: 1,
    guidance: {
      en: "Show the objects to remove and the fixed features around them. Preserve the original photo and visible defects.",
      fr: "Montrez les objets à retirer et les éléments fixes autour. Conservez la photo originale et laissez les défauts visibles.",
    },
  },
  enhance: {
    id: "ameliorer", labels: { en: "Enhance", fr: "Améliorer" }, maxPhotos: 1,
    guidance: {
      en: "Use the sharpest original. After adjustment, check that colors, visible condition and the view through windows still reflect the property.",
      fr: "Choisissez l’original le plus net. Après retouche, vérifiez que les couleurs, l’état visible et la vue par les fenêtres restent fidèles au bien.",
    },
  },
  sky: {
    id: "ciel", labels: { en: "Sky", fr: "Ciel" }, maxPhotos: 1,
    guidance: {
      en: "Keep the roofline and horizon visible. Check that the edit preserves the building and its surroundings.",
      fr: "Gardez le contour du toit et l’horizon visibles. Vérifiez que la retouche préserve le bâtiment et ses alentours.",
    },
  },
  panorama: {
    id: "panorama", labels: { en: "Panorama 360", fr: "Panorama 360" }, maxPhotos: 5,
    guidance: {
      en: "Take overlapping angles of the same room at a consistent camera height. Check seams, repeated objects and geometry. Present each room as its own view.",
      fr: "Prenez des vues qui se recouvrent de la même pièce, à hauteur constante. Vérifiez les raccords, les répétitions et la géométrie. Présentez chaque pièce dans sa propre vue.",
    },
  },
};

const localeField = z.enum(["en", "fr"]).default("en").describe("Language of the guidance and workspace");
const goalField = z.enum(Object.keys(capabilities)).describe("Edit or presentation goal");
const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

function workspaceUrl(locale, tool) {
  const path = locale === "fr" ? "/fr/outil" : "/en/ai-virtual-staging";
  const url = new URL(path, "https://roompano.com");
  url.search = new URLSearchParams({
    tool,
    utm_source: "mcp",
    utm_medium: "referral",
    utm_campaign: "listing-photo-prep",
  }).toString();
  return url.href;
}

function result(data) {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    structuredContent: data,
  };
}

function createServer() {
  const server = new McpServer({
    name: "roompano-mcp",
    title: "Roompano Listing Photo Planner",
    version,
    websiteUrl: "https://roompano.com/en",
  });

  server.registerTool("list_listing_workflows", {
    title: "List listing photo workflows",
    description: "List the supported editing goals, photo limits and preselected Roompano workspace URLs in French or English.",
    inputSchema: z.object({ locale: localeField }),
    annotations: readOnly,
  }, ({ locale }) => result({
    workflows: Object.entries(capabilities).map(([goal, tool]) => ({
      goal,
      name: tool.labels[locale],
      maxReferencePhotos: tool.maxPhotos,
      workspaceUrl: workspaceUrl(locale, tool.id),
    })),
  }));

  server.registerTool("plan_listing_photo", {
    title: "Plan a listing photo",
    description: "Get a shot plan, photo-count check, publication guidance and workspace URL for a real estate photo or 360° view.",
    inputSchema: z.object({
      goal: goalField,
      locale: localeField,
      photoCount: z.number().int().min(0).optional().describe("Number of available reference photos for this room or view"),
    }),
    annotations: readOnly,
  }, ({ goal, locale, photoCount }) => {
    const tool = capabilities[goal];
    const french = locale === "fr";
    const photoSelection = photoCount === undefined ? "unknown" : photoCount === 0
      ? "needs_photo" : photoCount > tool.maxPhotos ? "choose_subset" : "within_limit";
    return result({
      goal,
      tool: tool.labels[locale],
      maxReferencePhotos: tool.maxPhotos,
      photoSelection,
      guidance: tool.guidance[locale],
      publicationCheck: french
        ? "Conservez l’original et la mention visible sur l’image modifiée. Vérifiez les exigences du portail avant publication."
        : "Keep the original and the visible label on edited images. Check the listing portal’s requirements before publishing.",
      workspaceUrl: workspaceUrl(locale, tool.id),
      generationRequiresSignIn: true,
    });
  });
  return server;
}

serveStdio(createServer);
