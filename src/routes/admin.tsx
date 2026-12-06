import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useSession, useIsAdmin } from "@/lib/use-auth";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  profileQuery,
  contactMessagesQuery,
  sectionsQuery,
  homeCardsQuery,
  isDemoSocialUrl,
} from "@/lib/queries";
import { toast } from "sonner";
import { Loader2, LogOut, Plus, Trash2, Save, ArrowLeft } from "lucide-react";
import { MediaUploadButton } from "@/components/admin/MediaUploadButton";
import { QueryState } from "@/components/site/QueryState";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — Samarth Jain" },
      { name: "robots", content: "noindex,nofollow" },
    ],
  }),
  component: AdminPage,
});

type TabKey =
  | "profile"
  | "projects"
  | "certifications"
  | "participations"
  | "education"
  | "journey"
  | "experiences"
  | "tech"
  | "socials"
  | "messages"
  | "sections"
  | "board"
  | "home_cards"
  | "gallery";

const TABS: { key: TabKey; label: string }[] = [
  { key: "profile", label: "Profile" },
  { key: "home_cards", label: "Home Cards" },
  { key: "board", label: "Board" },
  { key: "sections", label: "Sections" },
  { key: "projects", label: "Projects" },
  { key: "certifications", label: "Certifications" },
  { key: "participations", label: "Participation" },
  { key: "education", label: "Education" },
  { key: "journey", label: "Journey" },
  { key: "experiences", label: "Experience" },
  { key: "tech", label: "Tech Stack" },
  { key: "socials", label: "Contact & Socials" },
  { key: "gallery", label: "Gallery" },
  { key: "messages", label: "Messages" },
];

function AdminPage() {
  const navigate = useNavigate();
  const { user, loading } = useSession();
  const { data: isAdmin, isLoading: adminLoading, error: adminError } = useIsAdmin(user);
  const [tab, setTab] = useState<TabKey>("profile");

  useEffect(() => {
    if (!loading && !user) navigate({ to: "/auth" });
  }, [loading, user, navigate]);

  if (loading || adminLoading) {
    return (
      <div className="min-h-screen grid place-items-center">
        <Loader2 className="size-6 animate-spin text-primary" />
      </div>
    );
  }
  if (!user) return null;
  if (adminError) {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="glass rounded-3xl p-8 max-w-md text-center">
          <h1 className="font-display text-xl">Could not verify admin access</h1>
          <p className="mt-2 text-sm text-muted-foreground">{adminError.message}</p>
        </div>
      </div>
    );
  }
  if (!isAdmin) {
    return (
      <div className="min-h-screen grid place-items-center px-4">
        <div className="glass rounded-3xl p-8 max-w-md text-center">
          <h1 className="font-display text-xl">Not authorized</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You need admin access to view this page.
          </p>
          <Link
            to="/auth"
            className="mt-4 inline-flex h-10 px-4 items-center rounded-xl bg-primary text-primary-foreground"
          >
            Go to sign in
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <div className="container-wide py-6 sm:py-8">
        <div className="flex items-center justify-between gap-3 flex-wrap mb-6">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="grid place-items-center h-9 w-9 rounded-xl glass hover:text-primary"
            >
              <ArrowLeft className="size-4" />
            </Link>
            <div>
              <h1 className="font-display text-2xl font-bold">Admin</h1>
              <p className="text-xs text-muted-foreground">{user.email}</p>
            </div>
          </div>
          <button
            onClick={async () => {
              await supabase.auth.signOut();
              navigate({ to: "/auth" });
            }}
            className="inline-flex items-center gap-2 h-9 px-3 rounded-xl glass hover:text-destructive text-sm"
          >
            <LogOut className="size-4" /> Sign out
          </button>
        </div>

        <div
          className="admin-tab-scroll glass mb-6 overflow-x-auto rounded-2xl p-2"
          role="group"
          aria-label="Admin sections; scroll horizontally for more"
          tabIndex={0}
        >
          <div className="flex min-w-max gap-1">
            {TABS.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                aria-pressed={tab === t.key}
                className={`rounded-lg px-3 py-1.5 text-sm whitespace-nowrap transition-all ${
                  tab === t.key
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:bg-accent/40 hover:text-foreground"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        <div key={tab} className="admin-editor-panel glass min-h-[60vh] rounded-3xl p-4 sm:p-6">
          {tab === "profile" && <ProfileEditor />}
          {tab === "home_cards" && (
            <TableEditor
              tableName="home_cards"
              queryKey={homeCardsQuery.queryKey[0]}
              columns={HOME_CARD_COLS}
            />
          )}
          {tab === "sections" && <SectionsEditor />}
          {tab === "projects" && (
            <TableEditor tableName="projects" queryKey="projects" columns={PROJECT_COLS} />
          )}
          {tab === "certifications" && (
            <TableEditor tableName="certifications" queryKey="certifications" columns={CERT_COLS} />
          )}
          {tab === "participations" && (
            <TableEditor tableName="participations" queryKey="participations" columns={PART_COLS} />
          )}
          {tab === "education" && (
            <TableEditor tableName="education" queryKey="education" columns={EDU_COLS} />
          )}
          {tab === "journey" && (
            <TableEditor tableName="journey_milestones" queryKey="journey" columns={JOURNEY_COLS} />
          )}
          {tab === "experiences" && (
            <TableEditor tableName="experiences" queryKey="experiences" columns={EXP_COLS} />
          )}
          {tab === "tech" && (
            <TableEditor tableName="tech_stack" queryKey="tech_stack" columns={TECH_COLS} />
          )}
          {tab === "socials" && (
            <TableEditor tableName="social_links" queryKey="socials" columns={SOCIAL_COLS} />
          )}
          {tab === "board" && (
            <TableEditor tableName="board_pieces" queryKey="board_pieces" columns={BOARD_COLS} />
          )}
          {tab === "gallery" && (
            <TableEditor tableName="gallery_items" queryKey="gallery" columns={GALLERY_COLS} />
          )}
          {tab === "messages" && <Messages />}
        </div>
      </div>
    </div>
  );
}

/* ---------- Profile editor (single row) ---------- */

function ProfileEditor() {
  const qc = useQueryClient();
  const { data: profile, isLoading, error, refetch } = useQuery(profileQuery);
  const [form, setForm] = useState<Record<string, unknown>>({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (profile) setForm(profile as Record<string, unknown>);
  }, [profile]);

  async function save() {
    setBusy(true);
    const payload = {
      ...form,
      hero_roles: parseArray(form.hero_roles),
      skills: parseArray(form.skills),
    };
    const { error } = profile
      ? await supabase.from("profile").update(payload).eq("id", profile.id)
      : await supabase.from("profile").insert(payload);
    setBusy(false);
    if (error) return toast.error(error.message);
    toast.success("Profile saved.");
    await qc.refetchQueries({ queryKey: profileQuery.queryKey });
  }

  if (isLoading) return <AdminEditorSkeleton rows={1} fieldsPerRow={14} />;
  if (error) return <QueryState error={error} onRetry={() => void refetch()} />;
  const fields: [string, string, "text" | "textarea"][] = [
    ["name", "Name", "text"],
    ["tagline", "Tagline", "textarea"],
    ["objective", "Resume objective / summary", "textarea"],
    ["bio", "Bio", "textarea"],
    ["about_focus", "About — Focus label", "text"],
    ["about_currently", "About — Currently label", "text"],
    ["about_community", "About — Community label", "text"],
    ["location", "Location", "text"],
    ["city", "City (resume header)", "text"],
    ["phone", "Phone (resume header)", "text"],
    ["email_public", "Public email", "text"],
    ["linkedin_url", "LinkedIn URL", "text"],
    ["github_url", "GitHub URL", "text"],
    ["skills", "Skills (comma separated)", "text"],
    ["avatar_url", "About photo / Avatar URL", "text"],
    ["resume_url", "Uploaded resume URL", "text"],
    ["hero_roles", "Hero roles (comma separated)", "text"],
  ];
  const isArrayField = (k: string) => k === "hero_roles" || k === "skills";

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-muted-foreground">
        Contact email, LinkedIn, and GitHub values below are used by the Contact section and footer.
        Use the Contact & Socials tab for additional social links.
      </div>
      {/* I1: 2-column grid on desktop so the panel uses its full width */}
      <div className="grid md:grid-cols-2 gap-4">
        {fields.map(([k, label, type]) => (
          <div key={k} className={type === "textarea" ? "md:col-span-2" : ""}>
            <label className="text-xs uppercase tracking-widest text-muted-foreground">
              {label}
            </label>
            {type === "textarea" ? (
              <textarea
                value={String(form[k] ?? "")}
                onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                rows={3}
                className="mt-1 w-full rounded-xl bg-transparent border border-glass-border px-4 py-3 outline-none focus:ring-2 ring-primary/40"
              />
            ) : (
              <div className="mt-1 flex gap-2 items-center">
                <input
                  value={isArrayField(k) ? formatArray(form[k]) : String(form[k] ?? "")}
                  onChange={(e) => setForm({ ...form, [k]: e.target.value })}
                  className="w-full h-11 rounded-xl bg-transparent border border-glass-border px-4 outline-none focus:ring-2 ring-primary/40"
                />
                {k === "avatar_url" && (
                  <MediaUploadButton
                    folder="avatar"
                    accept="image/*"
                    onUploaded={(url) => setForm((f) => ({ ...f, avatar_url: url }))}
                  />
                )}
                {k === "resume_url" && (
                  <MediaUploadButton
                    folder="resume"
                    accept="application/pdf"
                    label="Upload PDF"
                    onUploaded={(url) => setForm((f) => ({ ...f, resume_url: url }))}
                  />
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      <div>
        <label className="text-xs uppercase tracking-widest text-muted-foreground">
          Resume download mode
        </label>
        <select
          value={String(form.resume_mode ?? "generated")}
          onChange={(e) => setForm({ ...form, resume_mode: e.target.value })}
          className="mt-1 w-full h-11 rounded-xl bg-background border border-glass-border px-4 outline-none focus:ring-2 ring-primary/40"
        >
          <option value="generated">Auto-generate from my live content</option>
          <option value="upload">Use my uploaded PDF above</option>
        </select>
      </div>

      <button
        onClick={save}
        disabled={busy}
        className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-primary text-primary-foreground disabled:opacity-60"
      >
        {busy ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />} Save
      </button>
    </div>
  );
}

/* ---------- Generic table editor ---------- */

type Col = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "number" | "bool" | "date" | "array" | "json";
};

function TableEditor({
  tableName,
  queryKey,
  columns,
}: {
  tableName: string;
  queryKey: string;
  columns: Col[];
}) {
  const qc = useQueryClient();
  const {
    data: rows = [],
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: [queryKey],
    queryFn: async () => {
      const { data, error } = await supabase
        .from(tableName as never)
        .select("*")
        .order("sort_order" as never, { ascending: true });
      if (error) throw error;
      return (data ?? []) as Record<string, unknown>[];
    },
  });

  const [drafts, setDrafts] = useState<Record<string, Record<string, unknown>>>({});
  const list = useMemo(
    () => rows.map((r) => ({ ...r, ...(drafts[(r as { id: string }).id] ?? {}) })),
    [rows, drafts],
  );
  const hasDemoSocialUrls =
    tableName === "social_links" && rows.some((row) => isDemoSocialUrl(String(row.url ?? "")));

  if (isLoading) return <AdminEditorSkeleton />;
  if (error) return <QueryState error={error} onRetry={() => void refetch()} />;

  function setField(id: string, k: string, v: unknown) {
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? {}), [k]: v } }));
  }

  async function saveRow(id: string) {
    const patch = drafts[id];
    if (!patch) return;
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(patch)) {
      const col = columns.find((c) => c.key === k);
      if (col?.type === "array") payload[k] = parseArray(v);
      else if (col?.type === "json") {
        try {
          payload[k] = typeof v === "string" ? JSON.parse(v) : v;
        } catch {
          toast.error(`Invalid JSON for ${k}`);
          return;
        }
      } else if (col?.type === "number") payload[k] = Number(v);
      else if (col?.type === "bool") payload[k] = !!v;
      else payload[k] = v === "" ? null : v;
    }
    const { error } = await supabase
      .from(tableName as never)
      .update(payload as never)
      .eq("id" as never, id as never);
    if (error) return toast.error(error.message);
    toast.success("Saved");
    setDrafts((d) => {
      const n = { ...d };
      delete n[id];
      return n;
    });
    await qc.refetchQueries({ queryKey: [queryKey] });
  }

  async function del(id: string) {
    if (!confirm("Delete this row?")) return;
    const { error } = await supabase
      .from(tableName as never)
      .delete()
      .eq("id" as never, id as never);
    if (error) return toast.error(error.message);
    toast.success("Deleted");
    await qc.refetchQueries({ queryKey: [queryKey] });
  }

  async function add() {
    const insert: Record<string, unknown> = {};
    for (const c of columns) {
      if (c.type === "number") insert[c.key] = 0;
      else if (c.type === "bool") insert[c.key] = true;
      else if (c.type === "array") insert[c.key] = [];
      else if (c.type === "json") insert[c.key] = [];
      else if (c.type === "date") insert[c.key] = null;
      else insert[c.key] = c.key === "sort_order" ? rows.length + 1 : "";
    }
    // Provide sensible required defaults
    const required = requiredDefaults(tableName);
    Object.assign(insert, required);
    const { error } = await supabase.from(tableName as never).insert(insert as never);
    if (error) return toast.error(error.message);
    toast.success("Added");
    await qc.refetchQueries({ queryKey: [queryKey] });
  }

  return (
    <div>
      {hasDemoSocialUrls && (
        <div className="mb-4 rounded-xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm text-foreground">
          Placeholder demo links are hidden from the public site. Replace or delete them here to
          publish your real social profiles.
        </div>
      )}
      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-muted-foreground">{rows.length} rows</p>
        <button
          onClick={add}
          className="inline-flex items-center gap-2 h-9 px-3 rounded-xl bg-primary text-primary-foreground text-sm"
        >
          <Plus className="size-4" /> Add
        </button>
      </div>
      <div className="space-y-4">
        {list.map((row) => {
          const id = (row as { id: string }).id;
          const dirty = !!drafts[id];
          return (
            <div key={id} className="rounded-2xl border border-glass-border p-4">
              <div className="grid gap-3 md:grid-cols-2">
                {columns.map((c) => (
                  <div
                    key={c.key}
                    className={c.type === "textarea" || c.type === "json" ? "md:col-span-2" : ""}
                  >
                    <label className="text-[10px] uppercase tracking-widest text-muted-foreground">
                      {c.label}
                    </label>
                    {c.type === "textarea" ? (
                      <textarea
                        value={String(row[c.key] ?? "")}
                        onChange={(e) => setField(id, c.key, e.target.value)}
                        rows={3}
                        className="mt-1 w-full rounded-lg bg-transparent border border-glass-border px-3 py-2 text-sm outline-none focus:ring-2 ring-primary/40"
                      />
                    ) : c.type === "bool" ? (
                      <div className="mt-1">
                        <input
                          type="checkbox"
                          checked={!!row[c.key]}
                          onChange={(e) => setField(id, c.key, e.target.checked)}
                          className="size-4"
                        />
                      </div>
                    ) : c.type === "array" ? (
                      <input
                        value={formatArray(row[c.key])}
                        onChange={(e) => setField(id, c.key, e.target.value)}
                        placeholder="comma, separated"
                        className="mt-1 w-full h-9 rounded-lg bg-transparent border border-glass-border px-3 text-sm outline-none focus:ring-2 ring-primary/40"
                      />
                    ) : c.type === "json" ? (
                      <textarea
                        value={
                          typeof row[c.key] === "string"
                            ? String(row[c.key])
                            : JSON.stringify(row[c.key] ?? [], null, 2)
                        }
                        onChange={(e) => setField(id, c.key, e.target.value)}
                        rows={3}
                        className="mt-1 w-full rounded-lg bg-transparent border border-glass-border px-3 py-2 text-xs font-mono outline-none focus:ring-2 ring-primary/40"
                      />
                    ) : (
                      <div className="mt-1 flex gap-2 items-center">
                        <input
                          type={
                            c.type === "number" ? "number" : c.type === "date" ? "date" : "text"
                          }
                          value={String(row[c.key] ?? "")}
                          onChange={(e) => setField(id, c.key, e.target.value)}
                          className="w-full h-9 rounded-lg bg-transparent border border-glass-border px-3 text-sm outline-none focus:ring-2 ring-primary/40"
                        />
                        {c.key.endsWith("_url") &&
                          c.key !== "github_url" &&
                          c.key !== "live_url" &&
                          c.key !== "verify_url" &&
                          c.key !== "url" && (
                            <MediaUploadButton
                              folder={tableName}
                              accept={c.key === "file_url" ? "application/pdf,image/*" : "image/*"}
                              onUploaded={(url) => setField(id, c.key, url)}
                            />
                          )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-end gap-2">
                <span
                  className={`mr-auto self-center text-xs ${
                    dirty ? "text-primary" : "text-muted-foreground"
                  }`}
                  aria-live="polite"
                >
                  {dirty ? "Unsaved changes" : "All changes saved"}
                </span>
                <button
                  onClick={() => del(id)}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg hover:bg-destructive/10 text-destructive text-sm"
                >
                  <Trash2 className="size-4" /> Delete
                </button>
                <button
                  onClick={() => saveRow(id)}
                  disabled={!dirty}
                  className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg bg-primary text-primary-foreground text-sm disabled:opacity-40"
                >
                  <Save className="size-4" /> {dirty ? "Save changes" : "Saved"}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function requiredDefaults(table: string): Record<string, unknown> {
  switch (table) {
    case "projects":
      return {
        title: "New project",
        slug: `project-${Date.now()}`,
        short_desc: "",
        description: "",
        category: "AI",
        tech: [],
        published: true,
      };
    case "certifications":
      return { title: "New certification", organization: "Org", category: "Microsoft" };
    case "participations":
      return { title: "New event", organizer: "Org", category: "Hackathon" };
    case "education":
      return { degree: "Degree", institution: "Institution" };
    case "journey_milestones":
      return { title: "Milestone", description: "" };
    case "experiences":
      return { role: "Role", organization: "Org", type: "internship" };
    case "tech_stack":
      return { name: "Tech", category: "general" };
    case "social_links":
      return { platform: "New", url: "", icon: "link" };
    case "board_pieces":
      return { piece: "pawn", label: "New section", section_key: "about", square: "h2", intro: "" };
    case "home_cards":
      return {
        card_key: `new-card-${Date.now()}`,
        eyebrow: "New card",
        title: "New card",
        front_text: "Add a short introduction",
        detail: "Add the details shown when this card is opened.",
        action_label: "Explore",
        target_section: "projects",
        icon: "sparkles",
        accent: "gold",
        enabled: false,
        sort_order: 0,
      };
    case "gallery_items":
      return { image_url: "" };
    default:
      return {};
  }
}

function AdminEditorSkeleton({
  rows = 3,
  fieldsPerRow = 5,
}: {
  rows?: number;
  fieldsPerRow?: number;
}) {
  return (
    /* I4: min-height matches the panel so tab switching doesn't cause height collapse */
    <div
      role="status"
      aria-label="Loading admin editor"
      className="animate-pulse space-y-4 min-h-[60vh]"
    >
      <div className="flex items-center justify-between">
        <div className="h-4 w-24 rounded bg-muted" />
        <div className="h-9 w-20 rounded-xl bg-muted" />
      </div>
      {Array.from({ length: rows }, (_, row) => (
        <div key={row} className="rounded-2xl border border-glass-border p-4">
          <div className="mb-4 h-4 w-28 rounded bg-muted" />
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: fieldsPerRow }, (_, field) => (
              <div key={field} className="space-y-2">
                <div className="h-3 w-24 rounded bg-muted" />
                <div className="h-9 rounded-lg bg-muted" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Messages ---------- */

function Messages() {
  const qc = useQueryClient();
  const { data: msgs = [] } = useQuery(contactMessagesQuery);
  async function toggleRead(id: string, read: boolean) {
    const { error } = await supabase
      .from("contact_messages")
      .update({ is_read: read })
      .eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: contactMessagesQuery.queryKey });
  }
  async function del(id: string) {
    if (!confirm("Delete this message?")) return;
    const { error } = await supabase.from("contact_messages").delete().eq("id", id);
    if (error) return toast.error(error.message);
    qc.invalidateQueries({ queryKey: contactMessagesQuery.queryKey });
  }
  return (
    <div className="space-y-3">
      {msgs.length === 0 && <p className="text-sm text-muted-foreground">No messages yet.</p>}
      {msgs.map((m) => (
        <div
          key={m.id}
          className={`rounded-2xl border p-4 ${m.is_read ? "border-glass-border opacity-70" : "border-primary/40"}`}
        >
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div className="font-semibold">
                {m.name}{" "}
                <span className="text-xs text-muted-foreground font-normal">· {m.email}</span>
              </div>
              {m.subject && <div className="text-sm text-primary">{m.subject}</div>}
            </div>
            <div className="text-xs text-muted-foreground">
              {new Date(m.created_at).toLocaleString()}
            </div>
          </div>
          <p className="mt-2 text-sm whitespace-pre-wrap">{m.message}</p>
          <div className="mt-3 flex gap-2 justify-end">
            <button
              onClick={() => toggleRead(m.id, !m.is_read)}
              className="text-xs px-3 py-1.5 rounded-lg glass hover:text-primary"
            >
              Mark {m.is_read ? "unread" : "read"}
            </button>
            <button
              onClick={() => del(m.id)}
              className="text-xs px-3 py-1.5 rounded-lg hover:bg-destructive/10 text-destructive"
            >
              Delete
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}

/* ---------- Column definitions ---------- */

const COMMON_META: Col[] = [
  { key: "sort_order", label: "Order", type: "number" },
  { key: "published", label: "Published (visible on site)", type: "bool" },
];

const PROJECT_COLS: Col[] = [
  { key: "title", label: "Title" },
  { key: "slug", label: "Slug" },
  { key: "category", label: "Category" },
  { key: "short_desc", label: "Short description", type: "textarea" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "problem", label: "Problem", type: "textarea" },
  { key: "solution", label: "Solution", type: "textarea" },
  { key: "features", label: "Features (JSON array)", type: "json" },
  { key: "tech", label: "Tech (comma)", type: "array" },
  { key: "cover_url", label: "Cover URL" },
  { key: "github_url", label: "GitHub URL" },
  { key: "live_url", label: "Live URL" },
  { key: "challenges", label: "Challenges", type: "textarea" },
  { key: "future", label: "Future work", type: "textarea" },
  ...COMMON_META,
];

const CERT_COLS: Col[] = [
  { key: "title", label: "Title" },
  { key: "organization", label: "Organization" },
  { key: "category", label: "Category" },
  { key: "issued_on", label: "Issued on", type: "date" },
  { key: "credential_id", label: "Credential ID" },
  { key: "verify_url", label: "Verify URL" },
  { key: "image_url", label: "Image URL" },
  { key: "file_url", label: "File URL" },
  ...COMMON_META,
];

const PART_COLS: Col[] = [
  { key: "title", label: "Title" },
  { key: "organizer", label: "Organizer" },
  { key: "category", label: "Category" },
  { key: "event_date", label: "Event date", type: "date" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "image_url", label: "Image URL" },
  ...COMMON_META,
];

const EDU_COLS: Col[] = [
  { key: "degree", label: "Degree" },
  { key: "institution", label: "Institution" },
  { key: "field", label: "Field" },
  { key: "start_date", label: "Start", type: "date" },
  { key: "end_date", label: "End", type: "date" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "sort_order", label: "Order", type: "number" },
];

const JOURNEY_COLS: Col[] = [
  { key: "title", label: "Title" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "milestone_date", label: "Date", type: "date" },
  { key: "image_url", label: "Image URL (optional)" },
  { key: "sort_order", label: "Order", type: "number" },
];

const EXP_COLS: Col[] = [
  { key: "role", label: "Role" },
  { key: "organization", label: "Organization" },
  { key: "type", label: "Type" },
  { key: "start_date", label: "Start", type: "date" },
  { key: "end_date", label: "End", type: "date" },
  { key: "description", label: "Description", type: "textarea" },
  { key: "sort_order", label: "Order", type: "number" },
];

const TECH_COLS: Col[] = [
  { key: "name", label: "Name" },
  { key: "category", label: "Category" },
  { key: "icon", label: "Icon" },
  { key: "orbit_ring", label: "Orbit ring", type: "number" },
  { key: "sort_order", label: "Order", type: "number" },
];

const SOCIAL_COLS: Col[] = [
  { key: "platform", label: "Platform" },
  { key: "url", label: "URL" },
  { key: "icon", label: "Icon key" },
  { key: "sort_order", label: "Order", type: "number" },
];

const BOARD_COLS: Col[] = [
  { key: "piece", label: "Piece (king/queen/rook/bishop/knight/pawn)" },
  { key: "label", label: "Label" },
  {
    key: "section_key",
    label:
      "Section key (about, projects, skills, experience, journey, education, achievements, gallery, contact)",
  },
  { key: "square", label: "Board square (e.g. e1)" },
  { key: "intro", label: "Intro line", type: "textarea" },
  { key: "enabled", label: "Enabled", type: "bool" },
  { key: "sort_order", label: "Order", type: "number" },
];

const HOME_CARD_COLS: Col[] = [
  { key: "card_key", label: "Unique key (lowercase, hyphenated)" },
  { key: "eyebrow", label: "Small label" },
  { key: "title", label: "Title" },
  { key: "front_text", label: "Front text" },
  { key: "detail", label: "Revealed details", type: "textarea" },
  { key: "action_label", label: "Link label" },
  { key: "target_section", label: "Link to chapter (e.g. projects)" },
  { key: "icon", label: "Icon (folder-kanban, braces, sparkles)" },
  { key: "accent", label: "Accent (gold, ice, violet)" },
  { key: "enabled", label: "Visible on Home", type: "bool" },
  { key: "sort_order", label: "Order", type: "number" },
];

const GALLERY_COLS: Col[] = [
  { key: "image_url", label: "Image URL" },
  { key: "title", label: "Title (optional)" },
  { key: "caption", label: "Caption (optional)" },
  { key: "sort_order", label: "Order", type: "number" },
];

/* ---------- helpers ---------- */

function parseArray(v: unknown): string[] {
  if (Array.isArray(v)) return v as string[];
  if (typeof v !== "string") return [];
  return v
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
}
function formatArray(v: unknown): string {
  if (Array.isArray(v)) return v.join(", ");
  return typeof v === "string" ? v : "";
}

/* ---------- Sections manager ---------- */

type SectionRow = {
  id: string;
  key: string;
  label: string;
  enabled: boolean;
  sort_order: number;
  is_custom: boolean;
  layout: string;
  title: string;
  body: string;
  image_url: string | null;
};

function SectionsEditor() {
  const qc = useQueryClient();
  const { data: rows = [] } = useQuery(sectionsQuery);
  const list = (rows as SectionRow[])
    .filter((section) => section.key !== "stats")
    .slice()
    .sort((a, b) => a.sort_order - b.sort_order);
  const refresh = () => qc.refetchQueries({ queryKey: sectionsQuery.queryKey });

  async function patch(id: string, values: Record<string, unknown>) {
    const { error } = await supabase
      .from("site_sections")
      .update(values as never)
      .eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  }
  async function move(i: number, dir: -1 | 1) {
    const a = list[i],
      b = list[i + dir];
    if (!a || !b) return;
    await supabase.from("site_sections").update({ sort_order: b.sort_order }).eq("id", a.id);
    await supabase.from("site_sections").update({ sort_order: a.sort_order }).eq("id", b.id);
    refresh();
  }
  async function addCustom() {
    const max = list.reduce((m, s) => Math.max(m, s.sort_order), 0);
    const { error } = await supabase.from("site_sections").insert({
      key: `custom-${Date.now()}`,
      label: "New section",
      title: "New section",
      body: "Write your content here.",
      is_custom: true,
      enabled: true,
      layout: "text",
      sort_order: max + 1,
    });
    if (error) return toast.error(error.message);
    toast.success("Section added.");
    refresh();
  }
  async function del(id: string) {
    if (!confirm("Delete this section?")) return;
    const { error } = await supabase.from("site_sections").delete().eq("id", id);
    if (error) return toast.error(error.message);
    refresh();
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <p className="text-sm text-muted-foreground">
          Show, hide, reorder or create sections of your site.
        </p>
        <button
          onClick={addCustom}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-xl bg-primary text-primary-foreground"
        >
          <Plus className="size-4" /> Add section
        </button>
      </div>

      {list.map((s, i) => (
        <div key={s.id} className="rounded-2xl border border-glass-border p-4 space-y-3">
          <div className="flex items-center gap-2 flex-wrap">
            <input
              value={s.label}
              onChange={(e) => patch(s.id, { label: e.target.value })}
              className="h-10 rounded-xl bg-transparent border border-glass-border px-3 flex-1 min-w-[10rem]"
            />
            <label className="inline-flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={s.enabled}
                onChange={(e) => patch(s.id, { enabled: e.target.checked })}
              />
              Visible
            </label>
            <button
              onClick={() => move(i, -1)}
              disabled={i === 0}
              className="h-10 px-3 rounded-xl border border-glass-border disabled:opacity-40"
            >
              ↑
            </button>
            <button
              onClick={() => move(i, 1)}
              disabled={i === list.length - 1}
              className="h-10 px-3 rounded-xl border border-glass-border disabled:opacity-40"
            >
              ↓
            </button>
            {s.is_custom && (
              <button
                onClick={() => del(s.id)}
                className="h-10 px-3 rounded-xl border border-glass-border text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            )}
          </div>

          {s.is_custom && (
            <div className="grid gap-3">
              <input
                value={s.title ?? ""}
                onChange={(e) => patch(s.id, { title: e.target.value })}
                placeholder="Heading"
                className="h-10 rounded-xl bg-transparent border border-glass-border px-3"
              />
              <textarea
                defaultValue={s.body ?? ""}
                onBlur={(e) => patch(s.id, { body: e.target.value })}
                rows={4}
                placeholder="Content (blank line = new paragraph / card)"
                className="rounded-xl bg-transparent border border-glass-border px-3 py-2"
              />
              <div className="flex gap-2 items-center flex-wrap">
                <select
                  value={s.layout ?? "text"}
                  onChange={(e) => patch(s.id, { layout: e.target.value })}
                  className="h-10 rounded-xl bg-background border border-glass-border px-3"
                >
                  <option value="text">Text</option>
                  <option value="text-image">Text + image</option>
                  <option value="cards">Cards</option>
                </select>
                <input
                  value={s.image_url ?? ""}
                  onChange={(e) => patch(s.id, { image_url: e.target.value })}
                  placeholder="Image URL"
                  className="h-10 rounded-xl bg-transparent border border-glass-border px-3 flex-1 min-w-[10rem]"
                />
                <MediaUploadButton
                  folder="sections"
                  accept="image/*"
                  onUploaded={(url) => patch(s.id, { image_url: url })}
                />
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
