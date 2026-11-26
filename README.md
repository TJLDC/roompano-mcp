# Roompano Listing Photo Planner

A read-only MCP server for real estate agents and photographers. Get preparation steps, reference photo limits and a preselected browser workspace for virtual staging, decluttering and room-by-room 360° views.

- `list_listing_workflows` lists six editing and presentation goals in English or French.
- `plan_listing_photo` checks the number of available images against the selected workflow, then returns a shot plan and publication checks.

For example, ask for a French checklist for a 360° view when you have six photos of one room. The server identifies how many references the workspace accepts and provides a link with Panorama 360 selected.

The server runs locally and takes only workflow choices and photo counts. Uploading and generating images takes place in the Roompano browser workspace after sign-in. Roompano offers a free trial and paid options.

## Install

Download the `.mcpb` from [GitHub Releases](https://github.com/TJLDC/roompano-mcp/releases/latest) and open it in a client that supports MCP bundles.

For stdio clients with Node.js 20 or later, use:

```json
{
  "mcpServers": {
    "roompano": {
      "command": "npx",
      "args": ["-y", "github:TJLDC/roompano-mcp#v1.0.0"]
    }
  }
}
```

The catalog is bundled with the server. To develop it locally, use `npm ci` and `npm test`.

[Roompano](https://roompano.com/en) · [Roompano France](https://roompano.com/fr)
