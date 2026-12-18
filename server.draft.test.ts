import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createFakePluginHost,
  makeMessageDispatchHookContext,
} from "@get-bb/plugin-sdk/testing";
import plugin from "./server";
import { installFakeGh } from "./testing/fake-gh";

let binDir: string;
let restoreEnv: () => void;

beforeEach(() => {
  binDir = mkdtempSync(join(tmpdir(), "bb-github-draft-"));
  restoreEnv = installFakeGh(
    binDir,
    `if (args[0] === "auth") { out("ok\\n"); process.exit(0); }
out("{}\\n");`,
  );
});

afterEach(() => {
  restoreEnv();
  rmSync(binDir, { recursive: true, force: true });
});

async function loadPlugin() {
  const host = createFakePluginHost({
    pluginId: "github-aa",
    settings: { extraRepos: "acme/widgets", defaultProject: "proj-default" },
  });
  await plugin(host.bb);
  return host;
}

function dispatch(
  harness: Awaited<ReturnType<typeof loadPlugin>>["harness"],
  threadId: string,
  text: string,
  status: "pending" | "idle" = "pending",
) {
  const hook = harness.registrations.hooks["message.dispatch"];
  if (hook === null) throw new Error("message.dispatch hook is not registered");
  return Promise.resolve(
    hook(
      makeMessageDispatchHookContext({
        attempt: "start-turn",
        thread: { id: threadId, status },
        input: { text },
      }),
    ),
  );
}

async function linksFor(
  harness: Awaited<ReturnType<typeof loadPlugin>>["harness"],
  key: string,
) {
  for (let attempt = 0; attempt < 20; attempt++) {
    const { links } = (await harness.callRpc("listLinks", null)) as {
      links: Record<string, Array<{ threadId: string }>>;
    };
    if (links[key] !== undefined) return links[key].map((l) => l.threadId);
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  return [];
}

describe("Send agent opens a draft instead of starting a thread", () => {
  it("returns the project and prompt without spawning a thread", async () => {
    const { harness } = await loadPlugin();

    const draft = await harness.callRpc("draftWork", {
      repo: "acme/widgets",
      number: 7,
    });

    expect(draft).toMatchObject({ projectId: "proj-default" });
    expect((draft as { prompt: string }).prompt).toContain(
      "Work on GitHub issue acme/widgets#7",
    );
    expect(harness.sdk.callsTo("threads.spawn")).toEqual([]);

    const review = await harness.callRpc("draftReview", {
      repo: "acme/widgets",
      number: 42,
    });
    expect((review as { prompt: string }).prompt).toContain(
      "Review GitHub pull request acme/widgets#42",
    );
  });

  it("links the first new thread that sends the drafted prompt, once", async () => {
    const { harness } = await loadPlugin();
    const draft = (await harness.callRpc("draftWork", {
      repo: "acme/widgets",
      number: 7,
    })) as { prompt: string };

    await expect(dispatch(harness, "thr_new", draft.prompt)).resolves.toEqual({
      action: "proceed",
    });
    expect(await linksFor(harness, "issue:acme/widgets#7")).toEqual(["thr_new"]);

    await dispatch(harness, "thr_other", draft.prompt);
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(await linksFor(harness, "issue:acme/widgets#7")).toEqual(["thr_new"]);
  });

  it("ignores other issue numbers, existing threads and undrafted sends", async () => {
    const { harness } = await loadPlugin();

    await expect(
      dispatch(harness, "thr_plain", "Work on GitHub issue acme/widgets#7"),
    ).resolves.toEqual({ action: "proceed" });

    await harness.callRpc("draftWork", { repo: "acme/widgets", number: 7 });
    await dispatch(harness, "thr_70", "Look at acme/widgets#70 instead");
    await dispatch(harness, "thr_old", "acme/widgets#7", "idle");
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(await linksFor(harness, "issue:acme/widgets#7")).toEqual([]);

    await dispatch(harness, "thr_right", "Fix acme/widgets#7.");
    expect(await linksFor(harness, "issue:acme/widgets#7")).toEqual([
      "thr_right",
    ]);
  });
});
