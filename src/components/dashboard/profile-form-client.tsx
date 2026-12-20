"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  requestAccountDeletionAction,
  updateProfileAction,
} from "@/actions/profile";
import { signOut } from "@/lib/auth/client";
import {
  TAXPAYER_CATEGORY_LABELS,
  TAX_LOCATION_LABELS,
} from "@/types/tax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNative } from "@/components/ui/select-native";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function ProfileFormClient({
  initial,
}: {
  initial: {
    name: string;
    email: string;
    phone: string;
    tin: string;
    category: string;
    residency: string;
    location: string;
    role: string;
  };
}) {
  const router = useRouter();
  const [form, setForm] = React.useState(initial);
  const [saving, setSaving] = React.useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfileAction({
      name: form.name,
      phone: form.phone,
      tin: form.tin,
      category: form.category,
      residency: form.residency,
      location: form.location,
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Profile updated");
      router.refresh();
    } else {
      toast.error(res.error || "Could not update profile");
    }
  }

  async function handleDelete() {
    if (
      !confirm(
        "Request deletion of your account? You will be signed out immediately."
      )
    ) {
      return;
    }
    const res = await requestAccountDeletionAction();
    if (res.ok) {
      toast.success("Account marked for deletion");
      await signOut();
      router.push("/");
    } else {
      toast.error(res.error || "Could not delete account");
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Profile & Taxpayer Info</h1>
        <p className="text-sm text-muted-foreground">
          Defaults used whenever you start a new tax calculation.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Personal Details</CardTitle>
          <CardDescription>
            Your TIN is optional and never written to server logs.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="prof-name">Full Name</Label>
                <Input
                  id="prof-name"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-email">Email</Label>
                <Input id="prof-email" value={form.email} disabled />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-phone">Phone (optional)</Label>
                <Input
                  id="prof-phone"
                  value={form.phone}
                  placeholder="+880 1XXX-XXXXXX"
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-tin">12-digit e-TIN (optional)</Label>
                <Input
                  id="prof-tin"
                  value={form.tin}
                  maxLength={12}
                  placeholder="123456789012"
                  className="tabular-nums"
                  onChange={(e) => setForm({ ...form, tin: e.target.value })}
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-cat">Default Taxpayer Category</Label>
                <SelectNative
                  id="prof-cat"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                >
                  {Object.entries(TAXPAYER_CATEGORY_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </SelectNative>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="prof-loc">Default Location</Label>
                <SelectNative
                  id="prof-loc"
                  value={form.location}
                  onChange={(e) => setForm({ ...form, location: e.target.value })}
                >
                  {Object.entries(TAX_LOCATION_LABELS).map(([k, l]) => (
                    <option key={k} value={k}>
                      {l}
                    </option>
                  ))}
                </SelectNative>
              </div>
            </div>

            <Button type="submit" disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              Save Changes
            </Button>
          </form>
        </CardContent>
      </Card>

      {initial.role !== "super_admin" && (
        <Card className="border-destructive/30">
          <CardHeader>
            <CardTitle className="text-base text-destructive">Danger Zone</CardTitle>
            <CardDescription>
              Soft-delete your account and revoke access to your workspace.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button variant="destructive" size="sm" onClick={handleDelete}>
              <Trash2 className="h-4 w-4" /> Delete My Account
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
