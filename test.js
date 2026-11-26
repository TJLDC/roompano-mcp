import assert from "node:assert/strict";
import { test } from "node:test";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { fileURLToPath } from "node:url";

test("workflows and photo plans through the stdio transport", async () => {
  const transport = new StdioClientTransport({
    command: process.execPath,
    args: [fileURLToPath(new URL("./server.js", import.meta.url))],
  });
  const client = new Client({ name: "roompano-smoke-test", version: "1.0.0" });
  await client.connect(transport);
  try {
    const { tools } = await client.listTools();
    assert.equal(tools.length, 2);
    assert.ok(tools.every((tool) => tool.annotations.readOnlyHint));
    const defaults = await client.callTool({ name: "list_listing_workflows", arguments: {} });
    assert.equal(defaults.structuredContent.workflows.length, 6);
    assert.ok(defaults.structuredContent.workflows.every(({ workspaceUrl }) =>
      new URL(workspaceUrl).pathname === "/en/ai-virtual-staging"));

    for (const [photoCount, expected] of [[undefined, "unknown"], [0, "needs_photo"], [5, "within_limit"], [6, "choose_subset"]]) {
      const plan = await client.callTool({
        name: "plan_listing_photo",
        arguments: { goal: "panorama", locale: "fr", photoCount },
      });
      assert.equal(plan.structuredContent.photoSelection, expected);
      assert.equal(plan.structuredContent.maxReferencePhotos, 5);
      assert.equal(plan.structuredContent.generationRequiresSignIn, true);
      const url = new URL(plan.structuredContent.workspaceUrl);
      assert.equal(url.pathname, "/fr/outil");
      assert.equal(url.searchParams.get("tool"), "panorama");
      assert.equal(url.searchParams.get("utm_source"), "mcp");
    }
    const invalid = await client.callTool({
      name: "plan_listing_photo", arguments: { goal: "unsupported" },
    });
    assert.ok(invalid.isError);
  } finally {
    await client.close();
  }
});
