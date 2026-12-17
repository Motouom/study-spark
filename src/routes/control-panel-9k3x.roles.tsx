import { createFileRoute } from "@tanstack/react-router";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RefreshCw, ShieldCheck, UserCog } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAdminData, type AppRole, type UserRoleAssignment } from "@/hooks/use-admin-data";
import { roleLabel, type Role } from "@/lib/roles";

export const Route = createFileRoute("/control-panel-9k3x/roles")({
  component: RolesAdmin,
});

const ROLE_OPTIONS: Role[] = [
  "student",
  "teacher",
  "parent",
  "school_admin",
  "content_admin",
  "moderator",
  "platform_admin",
];

function RolesAdmin() {
  const { linkGuardian, listGuardianLinks, listRoles, listUserRoles, assignRole, removeRole } =
    useAdminData("actions");
  const [links, setLinks] = useState<Record<string, unknown>[]>([]);
  const [linkNotice, setLinkNotice] = useState("");
  async function refreshLinks() {
    try {
      setLinks(await listGuardianLinks());
      setLinkNotice("Links loaded");
    } catch {
      setLinkNotice("Could not load links.");
    }
  }
  const [roles, setRoles] = useState<AppRole[]>([]);
  const [resolved, setResolved] = useState("");
  const [busy, setBusy] = useState(false);
  const [userId, setUserId] = useState("");
  const [selectedRole, setSelectedRole] = useState<Role>("content_admin");
  const [assignments, setAssignments] = useState<UserRoleAssignment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadRoles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const rows = await listRoles();
      setRoles(
        rows.map((row) => ({
          id: String(row.id),
          label: String(row.label ?? row.id),
          description: String(row.description ?? ""),
          isStaff: Boolean(row.is_staff),
          rank: Number(row.rank ?? 0),
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load roles.");
    } finally {
      setLoading(false);
    }
  }, [listRoles]);

  const loadAssignments = useCallback(async () => {
    if (!userId.trim()) {
      setAssignments([]);
      return;
    }
    setError(null);
    try {
      setBusy(true);
      setResolved("");
      setAssignments([]);
      const rows = await listUserRoles(userId.trim());
      setResolved(userId.trim());
      setAssignments(
        rows.map((row) => ({
          userId: String(row.user_id),
          role: String(row.role),
          schoolId: row.school_id ? String(row.school_id) : null,
          grantedBy: row.granted_by ? String(row.granted_by) : null,
          createdAt: String(row.created_at ?? ""),
        })),
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load role assignments.");
    } finally {
      setBusy(false);
    }
  }, [listUserRoles, userId]);

  useEffect(() => {
    void loadRoles();
  }, [loadRoles]);

  const handleAssign = async () => {
    if (
      !resolved ||
      resolved !== userId.trim() ||
      busy ||
      !window.confirm("Assign " + roleLabel(selectedRole) + " to " + resolved + "?")
    )
      return;
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await assignRole(resolved, selectedRole);
      setNotice(`Assigned ${roleLabel(selectedRole)}.`);
      await loadAssignments();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not assign role.");
    }
  };

  const handleRemove = async (role: string) => {
    setError(null);
    setNotice(null);
    try {
      if (
        !resolved ||
        resolved !== userId.trim() ||
        busy ||
        !window.confirm("Remove " + role + " from " + resolved + "?")
      )
        return;
      setBusy(true);
      await removeRole(resolved, role);
      setNotice(`Removed ${roleLabel(role as Role)}.`);
      await loadAssignments();
    } catch (err) {
      setBusy(false);
      setError(err instanceof Error ? err.message : "Could not remove role.");
    }
  };

  return (
    <div className="p-6 md:p-8">
      <details className="mb-5 rounded-lg border p-4">
        <summary>Guardian links</summary>
        <form
          className="grid gap-3 py-4"
          onSubmit={async (e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const data = new FormData(form);
            setLinkNotice("Saving…");
            try {
              await linkGuardian(
                String(data.get("guardian")),
                String(data.get("student")),
                String(data.get("relationship")),
              );
              form.reset();
              await refreshLinks();
            } catch {
              setLinkNotice("Link failed. Verify both accounts.");
            }
          }}
        >
          {["guardian", "student"].map((key) => (
            <label key={key}>
              {key} UUID{" "}
              <input
                className="w-full bg-background"
                name={key}
                required
                pattern="[0-9a-fA-F-]{36}"
              />
            </label>
          ))}
          <label>
            Relationship{" "}
            <input
              className="bg-background"
              name="relationship"
              required
              maxLength={60}
              defaultValue="parent"
            />
          </label>
          <Button disabled={linkNotice === "Saving…"}>Link accounts</Button>
        </form>
        <Button onClick={refreshLinks}>Load links</Button>
        <p role="status">{linkNotice}</p>
        {links.map((row) => (
          <p key={String(row.id)} className="break-all">
            {String(row.guardian_id)} → {String(row.student_id)} ({String(row.relationship)})
          </p>
        ))}
      </details>
      <div className="mb-6 flex items-end justify-between">
        <div>
          <h1 className="font-display text-3xl">Roles &amp; permissions</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Assign or revoke roles. Refresh other sessions to update their menus.
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={() => void loadRoles()}>
          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
          Refresh
        </Button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 rounded-lg border border-success/30 bg-success/10 p-3 text-sm text-success">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <section className="rounded-xl border border-border bg-card p-5 lg:col-span-2">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-medium">
            <UserCog className="h-4 w-4 text-muted-foreground" /> Assign a role
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Input
              value={userId}
              disabled={busy}
              aria-label="User UUID"
              onChange={(e) => {
                setUserId(e.target.value);
                setAssignments([]);
                setResolved("");
                setError(null);
                setNotice(null);
              }}
              placeholder="User UUID"
              className="h-9 flex-1 font-mono text-xs"
            />
            <Button disabled={busy || !userId.trim()} onClick={() => void loadAssignments()}>
              {busy ? "Loading…" : "Look up roles"}
            </Button>
            <select
              disabled={busy}
              aria-label="Role"
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value as Role)}
              className="h-9 rounded-md border border-border bg-background px-3 text-sm"
            >
              {ROLE_OPTIONS.map((role) => (
                <option key={role} value={role}>
                  {roleLabel(role)}
                </option>
              ))}
            </select>
            <Button
              onClick={() => void handleAssign()}
              disabled={busy || !resolved || resolved !== userId.trim()}
            >
              Assign
            </Button>
          </div>

          <div className="mt-6">
            <h3 className="mb-2 text-xs font-medium text-muted-foreground">
              Current assignments {resolved}
            </h3>
            {assignments.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                {resolved
                  ? "No role assignments found for this user."
                  : "Enter a user UUID and select Look up roles."}
              </p>
            ) : (
              <ul className="divide-y divide-border rounded-lg border border-border">
                {assignments.map((assignment) => (
                  <li
                    key={assignment.role}
                    className="flex items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary">{roleLabel(assignment.role as Role)}</Badge>
                      <span className="font-mono text-xs text-muted-foreground">
                        {assignment.role}
                      </span>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={busy || !resolved}
                      onClick={() => void handleRemove(assignment.role)}
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card p-5">
          <h2 className="mb-4 flex items-center gap-2 text-sm font-medium">
            <ShieldCheck className="h-4 w-4 text-muted-foreground" /> Role catalogue
          </h2>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading roles...</p>
          ) : (
            <ul className="space-y-2">
              {roles.map((role) => (
                <li
                  key={role.id}
                  className="flex items-start justify-between gap-3 rounded-lg border border-border bg-secondary/30 px-3 py-2"
                >
                  <div>
                    <div className="text-sm font-medium">{role.label}</div>
                    <div className="text-xs text-muted-foreground">{role.description}</div>
                  </div>
                  <Badge variant={role.isStaff ? "default" : "secondary"}>
                    {role.isStaff ? "Staff" : "Member"}
                  </Badge>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
