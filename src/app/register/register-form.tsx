"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/display";
import { Input } from "@/components/ui/form";

export function RegisterForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = Object.fromEntries(new FormData(event.currentTarget));
    setLoading(true);
    setError(null);
    setFields({});
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "Could not create the account.");
        setFields(data.fields ?? {});
        setLoading(false);
        return;
      }
      router.replace(data.redirectTo);
      router.refresh();
    } catch {
      setError("Cannot reach the server. Check your connection.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      {error && <Alert tone="error">{error}</Alert>}
      <Input label="Full name" name="full_name" required autoComplete="name" error={fields.full_name} />
      <Input label="Email" name="email" type="email" required autoComplete="email" error={fields.email} />
      <Input
        label="Phone"
        name="phone"
        type="tel"
        required
        placeholder="0812345678"
        autoComplete="tel"
        error={fields.phone}
      />
      <Input
        label="Password"
        name="password"
        type="password"
        required
        hint="At least 8 characters"
        autoComplete="new-password"
        error={fields.password}
      />
      <Input
        label="Confirm password"
        name="confirm_password"
        type="password"
        required
        autoComplete="new-password"
        error={fields.confirm_password}
      />
      <Button type="submit" loading={loading} className="w-full">
        {loading ? "Creating account…" : "Create account"}
      </Button>
    </form>
  );
}
