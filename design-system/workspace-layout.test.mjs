import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = path => readFileSync(new URL("../" + path, import.meta.url), "utf8");
test("workspaces fill the rail-to-edge area with a single responsive gutter", () => {
  assert.match(read("design-system/tokens.css"), /--content-max:\s*100%/);
  assert.match(read("design-system/workspace-layout.css"), /min-width: 640px/);
  assert.match(read("design-system/workspace-layout.css"), /--gutter: var\(--space-6\)/);
  for (const [app, group] of [["frontend", "(app)"], ["webapp", "(shell)"]]) {
    assert.match(read(app+"/app/"+group+"/layout.tsx"), /workspace-layout\.css/);
    for(const page of ["help","settings"]) {
      const css = read(app+"/app/"+group+"/"+page+"/"+page+".css");
      assert.doesNotMatch(css, /max-inline-size:\s*1120px/);
      assert.match(css, /margin-inline: 0/);
    }
    assert.doesNotMatch(read(app+"/components/chat/AssistantChatView.tsx"), /max-w-3xl/);
  }
  for(const page of ["overview","accounts","calendar"]) assert.doesNotMatch(read("frontend/app/(app)/"+page+"/page.tsx"), /xl:max-w-\[1400px\]/);
  assert.doesNotMatch(read("design-system/planning.css"), /max-width:\s*(?:1240|920)px/);
  assert.doesNotMatch(read("frontend/components/advisor/advisor.css"), /max-width:\s*1390px/);
});
