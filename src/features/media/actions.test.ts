import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class UnauthorizedError extends Error {}
  return {
    UnauthorizedError,
    assertAdmin: vi.fn(),
    createClient: vi.fn(),
    deleteFiles: vi.fn(),
    updateTag: vi.fn(),
  };
});

vi.mock("@/lib/authorization/admin", () => ({
  assertAdmin: mocks.assertAdmin,
  UnauthorizedError: mocks.UnauthorizedError,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createClient,
}));
vi.mock("next/cache", () => ({ updateTag: mocks.updateTag }));
vi.mock("uploadthing/server", () => ({
  UTApi: class {
    deleteFiles = mocks.deleteFiles;
  },
}));

import {
  attachGalleryImages,
  deleteProjectMedia,
  reorderGalleryImages,
  setProjectCover,
} from "@/features/media/actions";
import { fakeSupabase } from "@/test/fake-supabase";

const PROJECT = "11111111-1111-4111-8111-111111111111";
const MEDIA = "22222222-2222-4222-8222-222222222222";
const file = (key: string) => ({ url: `https://app.ufs.sh/f/${key}`, key });

beforeEach(() => {
  vi.clearAllMocks();
  delete process.env.UPLOADTHING_TOKEN;
  mocks.assertAdmin.mockResolvedValue({ userId: "u1", email: "a@x.test" });
  mocks.deleteFiles.mockResolvedValue({ success: true });
});

describe("authorization", () => {
  it("rejects non-admins before touching the database or storage", async () => {
    mocks.assertAdmin.mockRejectedValue(new mocks.UnauthorizedError());
    const db = fakeSupabase(() => ({}));
    mocks.createClient.mockResolvedValue(db);

    const result = await deleteProjectMedia(MEDIA);
    expect(result).toEqual({
      ok: false,
      error: expect.stringContaining("administrator"),
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
    expect(mocks.deleteFiles).not.toHaveBeenCalled();
    expect((await setProjectCover(PROJECT, file("abcdefgh12"))).ok).toBe(false);
  });
});

describe("deleteProjectMedia", () => {
  function setup(references: number) {
    const db = fakeSupabase((c) => {
      if (c.table === "project_media" && c.op === "select" && c.filters.id)
        return { data: { file_key: "abcdefgh12" } };
      if (c.op === "select")
        return {
          count: references === 0 ? 0 : c.table === "projects" ? references : 0,
        };
      return {};
    });
    mocks.createClient.mockResolvedValue(db);
    return db;
  }

  it("deletes the stored file when nothing else references it", async () => {
    const db = setup(0);
    const r = await deleteProjectMedia(MEDIA);
    expect(r).toEqual({ ok: true, data: { fileDeleted: true } });
    expect(
      db.calls.some((c) => c.op === "delete" && c.table === "project_media"),
    ).toBe(true);
    expect(mocks.deleteFiles).toHaveBeenCalledWith("abcdefgh12");
    expect(mocks.updateTag).toHaveBeenCalledWith("projects");
  });

  it("keeps the stored file when another project still uses it", async () => {
    setup(1);
    const r = await deleteProjectMedia(MEDIA);
    expect(r).toEqual({ ok: true, data: { fileDeleted: false } });
    expect(mocks.deleteFiles).not.toHaveBeenCalled();
  });

  it("keeps the file when the reference check itself fails", async () => {
    const db = fakeSupabase((c) => {
      if (c.table === "project_media" && c.op === "select" && c.filters.id)
        return { data: { file_key: "abcdefgh12" } };
      if (c.op === "select") return { error: { message: "boom" } };
      return {};
    });
    mocks.createClient.mockResolvedValue(db);
    const r = await deleteProjectMedia(MEDIA);
    expect(r.ok).toBe(true);
    expect(mocks.deleteFiles).not.toHaveBeenCalled();
  });

  it("rejects a malformed id", async () => {
    const r = await deleteProjectMedia("not-a-uuid");
    expect(r.ok).toBe(false);
    expect(mocks.createClient).not.toHaveBeenCalled();
  });
});

describe("attachGalleryImages", () => {
  it("rejects URLs that are not UploadThing files, without touching the database", async () => {
    const r = await attachGalleryImages(PROJECT, [
      { url: "https://evil.example/f/abcdefgh12", key: "abcdefgh12" },
    ]);
    expect(r.ok).toBe(false);
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("pins the host to our app when a token is configured", async () => {
    process.env.UPLOADTHING_TOKEN = Buffer.from(
      JSON.stringify({ appId: "mine" }),
    ).toString("base64");
    const r = await attachGalleryImages(PROJECT, [file("abcdefgh12")]); // host app.ufs.sh
    expect(r.ok).toBe(false);
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("appends after the current last image, in order", async () => {
    const db = fakeSupabase((c) => {
      if (c.op === "select") return { data: { display_order: 4 } };
      if (c.op === "insert") return { data: [{ id: "m1" }, { id: "m2" }] };
      return {};
    });
    mocks.createClient.mockResolvedValue(db);
    const r = await attachGalleryImages(
      PROJECT,
      [file("abcdefgh12"), file("abcdefgh34")],
      " Alt ",
    );
    expect(r).toEqual({ ok: true, data: { ids: ["m1", "m2"] } });
    const insert = db.calls.find((c) => c.op === "insert")!;
    expect(
      (insert.payload as { display_order: number; alt_text: string }[]).map(
        (p) => p.display_order,
      ),
    ).toEqual([5, 6]);
    expect((insert.payload as { alt_text: string }[])[0].alt_text).toBe("Alt");
  });

  it("cleans up uploaded files if recording them fails", async () => {
    const db = fakeSupabase((c) => {
      if (c.op === "insert") return { error: { message: "rls" } };
      if (
        c.op === "select" &&
        c.table === "project_media" &&
        !("project_id" in c.filters)
      )
        return { count: 0 };
      if (c.op === "select" && c.table === "projects") return { count: 0 };
      return {};
    });
    mocks.createClient.mockResolvedValue(db);
    const r = await attachGalleryImages(PROJECT, [file("abcdefgh12")]);
    expect(r.ok).toBe(false);
    expect(mocks.deleteFiles).toHaveBeenCalledWith("abcdefgh12");
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });
});

describe("setProjectCover", () => {
  function setup(oldKey: string | null) {
    const db = fakeSupabase((c) => {
      if (c.table === "projects" && c.op === "select" && c.filters.id)
        return { data: { cover_image_key: oldKey } };
      if (c.op === "select") return { count: 0 };
      return {};
    });
    mocks.createClient.mockResolvedValue(db);
    return db;
  }

  it("replaces the cover and removes the old file", async () => {
    const db = setup("oldoldold1");
    const r = await setProjectCover(PROJECT, file("newnewnew1"));
    expect(r.ok).toBe(true);
    const update = db.calls.find((c) => c.op === "update")!;
    expect(update.payload).toEqual({
      cover_image_url: "https://app.ufs.sh/f/newnewnew1",
      cover_image_key: "newnewnew1",
    });
    expect(mocks.deleteFiles).toHaveBeenCalledWith("oldoldold1");
    expect(mocks.deleteFiles).not.toHaveBeenCalledWith("newnewnew1");
  });

  it("does not delete anything when the same file is set again", async () => {
    setup("samesame12");
    await setProjectCover(PROJECT, file("samesame12"));
    expect(mocks.deleteFiles).not.toHaveBeenCalled();
  });
});

describe("reorderGalleryImages", () => {
  it("calls the atomic RPC with validated ids", async () => {
    const db = fakeSupabase(() => ({}));
    mocks.createClient.mockResolvedValue(db);
    const r = await reorderGalleryImages(PROJECT, [MEDIA]);
    expect(r.ok).toBe(true);
    expect(db.calls[0]).toMatchObject({
      table: "rpc:reorder_project_media",
      payload: { target_project_id: PROJECT, ordered_ids: [MEDIA] },
    });
  });
  it("rejects non-uuid ids", async () => {
    expect((await reorderGalleryImages(PROJECT, ["x"])).ok).toBe(false);
  });
});
