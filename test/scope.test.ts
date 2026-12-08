import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import type { LoadedSchema } from "../extension/src/lib/schema-store";
import { globalScopes, loadScopeState, projectScopes, scopeFileLabel } from "../extension/src/lib/scope";
import { loadBundledSchema, tempDir } from "./helpers";

const schemas = { opencode: loadBundledSchema("config"), cli: loadBundledSchema("cli") };
const loader = async (kind: "opencode" | "cli"): Promise<LoadedSchema> => ({
  schema: schemas[kind],
  source: "bundled",
});

describe("scopes", () => {
  it("describes the global files", () => {
    const scopes = globalScopes({ home: "/Users/dev", env: {}, platform: "darwin", exists: () => false });
    expect(scopes.map((s) => [s.id, s.path, s.readOnly])).toEqual([
      ["global", "/Users/dev/.config/opencode/opencode.json", false],
      ["cli", "/Users/dev/.config/opencode/cli.json", false],
      ["system", "/Library/Application Support/opencode/opencode.json", true],
    ]);
  });

  it("offers both project files", () => {
    const scopes = projectScopes("/work/acme", { exists: () => false });
    expect(scopes.map(scopeFileLabel)).toEqual(["opencode.json", ".opencode/opencode.json"]);
    expect(scopes.map((s) => s.id)).toEqual(["project:/work/acme", "dot-dir:/work/acme"]);
  });

  it("loads a project scope with values inherited from the global config", async () => {
    const home = tempDir();
    const project = path.join(home, "work", "acme");
    fs.mkdirSync(path.join(home, ".config", "opencode"), { recursive: true });
    fs.writeFileSync(path.join(home, ".config", "opencode", "opencode.json"), '{ "share": "manual" }');
    fs.mkdirSync(project, { recursive: true });
    fs.writeFileSync(path.join(project, "opencode.json"), '{ "snapshots": false }');

    const options = { home, env: {}, platform: "linux" as const };
    const [scope] = projectScopes(project, options);
    const state = await loadScopeState(scope, loader, options);
    expect(state.doc.data).toEqual({ snapshots: false });
    expect(state.merged?.value).toMatchObject({ share: "manual", snapshots: false });
    expect(state.layers.map((l) => l.kind)).toEqual(["global", "project", "dot-dir", "system"]);
  });

  it("reads V1 keys in other files as their V2 form, but keeps this file's own keys", async () => {
    const home = tempDir();
    const project = path.join(home, "work", "acme");
    fs.mkdirSync(path.join(home, ".config", "opencode"), { recursive: true });
    fs.writeFileSync(
      path.join(home, ".config", "opencode", "opencode.json"),
      '{ "agent": { "reviewer": { "model": "acme/large" } }, "autoupdate": false }',
    );
    fs.mkdirSync(project, { recursive: true });
    fs.writeFileSync(path.join(project, "opencode.json"), '{ "autoshare": true }');

    const options = { home, env: {}, platform: "linux" as const };
    const [scope] = projectScopes(project, options);
    const state = await loadScopeState(scope, loader, options);
    expect(state.merged?.value).toMatchObject({ agents: { reviewer: { model: "acme/large" } }, update: "disable" });
    expect(state.merged?.value).not.toHaveProperty("agent");
    expect(state.layerDocs[0].data).toMatchObject({ agents: { reviewer: { model: "acme/large" } } });
    expect(state.layerDocs.find((d) => d.layer.id === scope.id)?.data).toEqual({ autoshare: true });
    expect(state.doc.data).toEqual({ autoshare: true });
  });
});
