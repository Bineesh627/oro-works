import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => {
  class UnauthorizedError extends Error {}
  return {
    UnauthorizedError,
    assertAdmin: vi.fn(),
    createClient: vi.fn(),
    deleteFiles: vi.fn(),
    missingEnv: [] as string[],
    updateTag: vi.fn(),
    revalidatePath: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
    redirect: vi.fn((to: string) => {
      throw Object.assign(new Error("NEXT_REDIRECT"), {
        digest: `NEXT_REDIRECT;${to}`,
      });
    }),
  };
});

vi.mock("@/lib/authorization/admin", () => ({
  assertAdmin: mocks.assertAdmin,
  UnauthorizedError: mocks.UnauthorizedError,
}));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: mocks.createClient,
}));
vi.mock("@/lib/supabase/config", () => ({
  isSupabaseConfigured: () => true,
  missingSupabaseEnv: () => mocks.missingEnv,
}));
vi.mock("next/cache", () => ({
  updateTag: mocks.updateTag,
  revalidatePath: mocks.revalidatePath,
}));
vi.mock("next/navigation", () => ({ redirect: mocks.redirect }));
vi.mock("uploadthing/server", () => ({
  UTApi: class {
    deleteFiles = mocks.deleteFiles;
  },
}));

import { signIn } from "@/features/auth/actions";
import { deleteCategory, createCategory } from "@/features/categories/actions";
import {
  createProject,
  deleteProject,
  setProjectFlag,
} from "@/features/projects/actions";
import { updateEnquiryStatus } from "@/features/enquiries/actions";
import { fakeSupabase, type Call } from "@/test/fake-supabase";

const ID = "11111111-1111-4111-8111-111111111111";
const CAT = "33333333-3333-4333-8333-333333333333";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.assertAdmin.mockResolvedValue({ userId: "u1", email: "a@x.test" });
  mocks.deleteFiles.mockResolvedValue({ success: true });
  mocks.missingEnv = [];
});

describe("signIn", () => {
  const form = (email: string, password: string) => {
    const fd = new FormData();
    fd.set("email", email);
    fd.set("password", password);
    return fd;
  };

  it("signs a non-admin user out and returns the generic error", async () => {
    const signOutFn = vi.fn().mockResolvedValue({});
    const db = Object.assign(
      fakeSupabase(() => ({ data: { role: "user" } })),
      {
        auth: {
          signInWithPassword: vi
            .fn()
            .mockResolvedValue({ data: { user: { id: "u2" } }, error: null }),
          signOut: signOutFn,
        },
      },
    );
    mocks.createClient.mockResolvedValue(db);
    const result = await signIn({ error: null }, form("user@x.test", "pw"));
    expect(result).toEqual({ error: "Invalid email or password." });
    expect(signOutFn).toHaveBeenCalled();
    expect(mocks.redirect).not.toHaveBeenCalled();
  });

  it("gives the same error for wrong credentials", async () => {
    mocks.createClient.mockResolvedValue({
      auth: {
        signInWithPassword: vi.fn().mockResolvedValue({
          data: { user: null },
          error: { message: "bad" },
        }),
      },
    });
    expect(await signIn({ error: null }, form("a@x.test", "nope"))).toEqual({
      error: "Invalid email or password.",
    });
  });

  it("rejects malformed input without calling Supabase", async () => {
    const result = await signIn({ error: null }, form("not-an-email", ""));
    expect(result.fields).toEqual({
      email: "Enter a valid email address.",
      password: "Enter your password.",
    });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("asks for the password when only the email is given", async () => {
    const result = await signIn({ error: null }, form("a@x.test", ""));
    expect(result.fields).toEqual({ password: "Enter your password." });
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("names the missing environment variables when Supabase is not configured", async () => {
    mocks.missingEnv = ["NEXT_PUBLIC_SUPABASE_URL"];
    const result = await signIn({ error: null }, form("a@x.test", "pw"));
    expect(result.error).toContain("NEXT_PUBLIC_SUPABASE_URL");
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("redirects an admin to the dashboard", async () => {
    mocks.createClient.mockResolvedValue(
      Object.assign(
        fakeSupabase(() => ({ data: { role: "admin" } })),
        {
          auth: {
            signInWithPassword: vi
              .fn()
              .mockResolvedValue({ data: { user: { id: "u1" } }, error: null }),
          },
        },
      ),
    );
    await expect(
      signIn({ error: null }, form("a@x.test", "pw")),
    ).rejects.toThrow("NEXT_REDIRECT");
    expect(mocks.redirect).toHaveBeenCalledWith("/admin/dashboard");
  });
});

describe("authorization on every admin action", () => {
  it("never reaches the database for non-admins", async () => {
    mocks.assertAdmin.mockRejectedValue(new mocks.UnauthorizedError());
    const results = await Promise.all([
      createProject({} as never),
      deleteProject(ID),
      setProjectFlag(ID, "is_published", true),
      createCategory({ name: "x" }),
      deleteCategory(CAT),
      updateEnquiryStatus(ID, "closed"),
    ]);
    for (const r of results) expect(r.ok).toBe(false);
    expect(mocks.createClient).not.toHaveBeenCalled();
  });
});

describe("categories", () => {
  it("blocks deleting a category that still has projects", async () => {
    // The database refuses the delete (foreign key); the action then counts
    // the projects to give a helpful message.
    const db = fakeSupabase((c: Call) =>
      c.table === "projects"
        ? { count: 2 }
        : c.op === "delete"
          ? { error: { message: "fk", code: "23503" } }
          : {},
    );
    mocks.createClient.mockResolvedValue(db);
    const r = await deleteCategory(CAT);
    expect(r).toEqual({
      ok: false,
      error: expect.stringContaining("2 projects"),
    });
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it("maps a duplicate slug to a friendly message", async () => {
    mocks.createClient.mockResolvedValue(
      fakeSupabase((c) =>
        c.op === "insert" ? { error: { message: "dup", code: "23505" } } : {},
      ),
    );
    const r = await createCategory({ name: "Web Design" });
    expect(r).toEqual({
      ok: false,
      error: expect.stringContaining("already exists"),
    });
  });
});

describe("projects", () => {
  const input = { title: "Café & Co", categoryId: CAT } as never;

  it("generates a slug and stores normalised values", async () => {
    const db = fakeSupabase((c) =>
      c.op === "insert" ? { data: { id: ID } } : {},
    );
    mocks.createClient.mockResolvedValue(db);
    const r = await createProject({
      ...(input as object),
      deliverables: "Logo\n\nLogo\nWebsite",
      technologies: "Next.js, React",
    } as never);
    expect(r).toEqual({ ok: true, data: { id: ID } });
    const row = db.calls.find((c) => c.op === "insert")!.payload as Record<
      string,
      unknown
    >;
    expect(row.slug).toBe("cafe-and-co");
    expect(row.deliverables).toEqual(["Logo", "Website"]);
    expect(row.is_published).toBe(false);
    expect(mocks.updateTag).toHaveBeenCalledWith("projects");
  });

  it("reports a slug conflict", async () => {
    mocks.createClient.mockResolvedValue(
      fakeSupabase((c) =>
        c.op === "insert" ? { error: { message: "dup", code: "23505" } } : {},
      ),
    );
    const r = await createProject(input);
    expect(r).toEqual({ ok: false, error: expect.stringContaining("slug") });
    expect(mocks.updateTag).not.toHaveBeenCalled();
  });

  it("rejects invalid input before the database", async () => {
    const r = await createProject({ title: "", categoryId: "nope" } as never);
    expect(r.ok).toBe(false);
    expect(mocks.createClient).not.toHaveBeenCalled();
  });

  it("deletes files of a deleted project only when unreferenced", async () => {
    let projectDeleted = false;
    const db = fakeSupabase((c) => {
      if (c.table === "projects" && c.op === "delete") projectDeleted = true;
      if (c.table === "projects" && c.op === "select" && c.filters.id === ID)
        return { data: { cover_image_key: "cover-key-123" } };
      if (c.table === "project_media" && c.filters.project_id === ID)
        return {
          data: [{ file_key: "gallery-key-1" }, { file_key: "shared-key-99" }],
        };
      // reference counts after delete: shared-key-99 is still used elsewhere
      if (c.filters.file_key === "shared-key-99") return { count: 1 };
      return { count: projectDeleted ? 0 : 1 };
    });
    mocks.createClient.mockResolvedValue(db);
    const r = await deleteProject(ID);
    expect(r.ok).toBe(true);
    const deleted = mocks.deleteFiles.mock.calls.map((c) => c[0]).sort();
    expect(deleted).toEqual(["cover-key-123", "gallery-key-1"]);
  });
});
