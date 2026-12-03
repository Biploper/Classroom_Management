import { useEffect, useRef, useState } from "react";
import { useGetIdentity } from "@refinedev/core";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { assetUrl, http } from "@/lib/api";

type Me = {
  name: string; email: string; age: number | null; phone: string | null;
  avatarUrl?: string | null;
  profile?: { section: string; course: string } | null;
};

const initials = (name = "") =>
  name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join("") || "?";

export default function StudentSettings() {
  const { data: me, refetch } = useGetIdentity<Me>();
  const fileRef = useRef<HTMLInputElement>(null);

  const [form, setForm] = useState({ name: "", age: "", phone: "", section: "", course: "" });
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [pw, setPw] = useState({ currentPassword: "", newPassword: "", confirm: "" });
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    if (!me) return;
    setForm({
      name: me.name ?? "",
      age: me.age?.toString() ?? "",
      phone: me.phone ?? "",
      section: me.profile?.section ?? "",
      course: me.profile?.course ?? "",
    });
  }, [me]);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await http("/account/profile", {
        method: "PATCH",
        body: JSON.stringify({ ...form, age: Number(form.age) }),
      });
      await refetch();
      toast.success("Profile updated");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setSaving(false);
    }
  };

  const onPickFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = ""; // allow re-selecting the same file
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) return toast.error("Use a JPG, PNG or WebP image");
    if (file.size > 2 * 1024 * 1024) return toast.error("Image must be under 2 MB");

    const data = new FormData();
    data.append("avatar", file);
    setUploading(true);
    try {
      await http("/account/avatar", { method: "POST", body: data });
      await refetch();
      toast.success("Profile picture updated");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const removeAvatar = async () => {
    try {
      await http("/account/avatar", { method: "DELETE" });
      await refetch();
      toast.success("Profile picture removed");
    } catch (err) {
      toast.error((err as Error).message);
    }
  };

  const changePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pw.newPassword !== pw.confirm) return toast.error("New passwords don't match");
    setChangingPw(true);
    try {
      await http("/account/password", {
        method: "POST",
        body: JSON.stringify({ currentPassword: pw.currentPassword, newPassword: pw.newPassword }),
      });
      setPw({ currentPassword: "", newPassword: "", confirm: "" });
      toast.success("Password changed");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setChangingPw(false);
    }
  };

  const text = (id: keyof typeof form, label: string, type = "text") => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} required value={form[id]} onChange={set(id)} />
    </div>
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6 p-6">
      <div>
        <h1 className="text-2xl font-semibold">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account and security.</p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Profile</CardTitle>
          <CardDescription>This is how you appear in the app.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex items-center gap-4">
            <Avatar className="size-20">
              <AvatarImage src={assetUrl(me?.avatarUrl)} alt={me?.name} />
              <AvatarFallback className="text-xl">{initials(me?.name)}</AvatarFallback>
            </Avatar>
            <div className="flex flex-wrap gap-2">
              <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={onPickFile} />
              <Button type="button" variant="outline" disabled={uploading} onClick={() => fileRef.current?.click()}>
                {uploading ? "Uploading..." : "Upload photo"}
              </Button>
              {me?.avatarUrl && (
                <Button type="button" variant="ghost" onClick={removeAvatar}>Remove</Button>
              )}
              <p className="w-full text-xs text-muted-foreground">JPG, PNG or WebP, up to 2 MB.</p>
            </div>
          </div>

          <form onSubmit={saveProfile} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={me?.email ?? ""} disabled />
            </div>
            {text("name", "Full name")}
            <div className="grid grid-cols-2 gap-4">
              {text("age", "Age", "number")}
              {text("phone", "Phone", "tel")}
            </div>
            <div className="grid grid-cols-2 gap-4">
              {text("section", "Section")}
              {text("course", "Course")}
            </div>
            <Button type="submit" disabled={saving}>{saving ? "Saving..." : "Save changes"}</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Password</CardTitle>
          <CardDescription>Use at least 8 characters.</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={changePassword} className="space-y-4">
            {(
              [
                ["currentPassword", "Current password", "current-password"],
                ["newPassword", "New password", "new-password"],
                ["confirm", "Confirm new password", "new-password"],
              ] as const
            ).map(([k, label, ac]) => (
              <div key={k} className="space-y-2">
                <Label htmlFor={k}>{label}</Label>
                <Input
                  id={k} type="password" required autoComplete={ac} value={pw[k]}
                  onChange={(e) => setPw((s) => ({ ...s, [k]: e.target.value }))}
                />
              </div>
            ))}
            <Button type="submit" disabled={changingPw}>{changingPw ? "Updating..." : "Change password"}</Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}