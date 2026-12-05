import { analyzeSnapshots } from "@changetrace/analysis-core";
import { canonicalParityReport, createParityInput, PARITY_FIXTURE } from "@changetrace/analysis-core/test-fixtures";
import { parseSourcesInBrowser } from "@changetrace/parser-adapters/browser";

export async function runBrowserParityReport() {
  const encode = (files: readonly { path: string; text: string; sha256: string }[]) => files.map((file) => ({ path: file.path, bytes: new TextEncoder().encode(file.text), sha256: file.sha256 }));
  const parsedBase = await parseSourcesInBrowser(encode(PARITY_FIXTURE.base), PARITY_FIXTURE.pullRequest.baseSha);
  const parsedHead = await parseSourcesInBrowser(encode(PARITY_FIXTURE.head), PARITY_FIXTURE.pullRequest.headSha);
  return canonicalParityReport(analyzeSnapshots(createParityInput(parsedBase, parsedHead)));
}
