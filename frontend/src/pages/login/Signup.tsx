import { useState } from "react";
import { useRegister } from "@refinedev/core";
import { Link } from "react-router";
import { GraduationCap, Loader2, School } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthLayout } from "@/components/AuthLayout";
import { PasswordField } from "@/components/PasswordField";
import { cn } from "@/lib/utils";
import type { Role } from "@/providers/auth";

const empty = {
  name: "", email: "", password: "", age: "", phone: "",
  section: "", course: "", inviteCode: "",
};

const ROLES = [
  { value: "student", label: "Student", hint: "Track my assignments", icon: GraduationCap },
  { value: "teacher", label: "Teacher", hint: "Post assignments", icon: School },
] as const;

export default function Signup() {
  const { mutate: register } = useRegister();
  const [role, setRole] = useState<Role>("student");
  const [form, setForm] = useState(empty);
  const [submitting, setSubmitting] = useState(false);

  const set = (k: keyof typeof empty) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm((f) => ({ ...f, [k]: e.target.value }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    const common = {
      role,
      name: form.name,
      email: form.email,
      password: form.password,
      age: Number(form.age),
      phone: form.phone,
    };
    const payload =
      role === "student"
        ? { ...common, section: form.section, course: form.course }
        : { ...common, inviteCode: form.inviteCode };

    register(payload, { onSettled: () => setSubmitting(false) });
  };

  const field = (
    id: keyof typeof empty,
    label: string,
    type = "text",
    placeholder?: string,
    autoComplete?: string
  ) => (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input
        id={id}
        type={type}
        required
        placeholder={placeholder}
        autoComplete={autoComplete}
        value={form[id]}
        onChange={set(id)}
      />
    </div>
  );

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join in under a minute."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-foreground underline underline-offset-4">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5">
        {/* Role picker */}
        <div className="space-y-2">
          <Label>I am a...</Label>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map(({ value, label, hint, icon: Icon }) => (
              <button
                key={value}
                type="button"
                aria-pressed={role === value}
                onClick={() => setRole(value)}
                className={cn(
                  "flex flex-col items-start gap-1 rounded-xl border p-4 text-left transition-all hover:bg-accent",
                  role === value && "border-primary bg-primary/5 ring-1 ring-primary"
                )}
              >
                <Icon className={cn("size-5", role === value ? "text-primary" : "text-muted-foreground")} />
                <span className="font-medium">{label}</span>
                <span className="text-xs text-muted-foreground">{hint}</span>
              </button>
            ))}
          </div>
        </div>

        {field("name", "Full name", "text", "Asha Sharma", "name")}
        {field("email", "Email", "email", "you@school.edu", "email")}

        <PasswordField
          id="password"
          label="Password"
          autoComplete="new-password"
          placeholder="At least 8 characters"
          value={form.password}
          onChange={(v) => setForm((f) => ({ ...f, password: v }))}
        />

        <div className="grid grid-cols-2 gap-4">
          {field("age", "Age", "number")}
          {field("phone", "Phone", "tel", "+977...", "tel")}
        </div>

        {role === "student" ? (
          <div className="grid grid-cols-2 gap-4">
            {field("section", "Section", "text", "A")}
            {field("course", "Course", "text", "Science")}
          </div>
        ) : (
          <PasswordField
            id="inviteCode"
            label="Teacher invite code"
            value={form.inviteCode}
            onChange={(v) => setForm((f) => ({ ...f, inviteCode: v }))}
          />
        )}

        <Button type="submit" size="lg" className="w-full" disabled={submitting}>
          {submitting && <Loader2 className="mr-2 size-4 animate-spin" />}
          {submitting ? "Creating account..." : "Create account"}
        </Button>
      </form>
    </AuthLayout>
  );
}