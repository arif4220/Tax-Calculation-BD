"use client";

import * as React from "react";
import { useTheme } from "next-themes";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { updatePreferencesAction } from "@/actions/profile";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { SelectNative } from "@/components/ui/select-native";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";

export function SettingsClient({
  initial,
}: {
  initial: {
    theme: string;
    language: string;
    emailNotifications: boolean;
  };
}) {
  const { setTheme } = useTheme();
  const [themePref, setThemePref] = React.useState(initial.theme || "system");
  const [language, setLanguage] = React.useState(initial.language || "en");
  const [notifications, setNotifications] = React.useState(
    initial.emailNotifications
  );
  const [saving, setSaving] = React.useState(false);

  async function onSave() {
    setSaving(true);
    setTheme(themePref);
    const res = await updatePreferencesAction({
      theme: themePref,
      language,
      emailNotifications: notifications,
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Settings saved");
    } else {
      toast.error(res.error || "Could not save settings");
    }
  }

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Appearance, language, and notification preferences.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Preferences</CardTitle>
          <CardDescription>Changes apply across all your devices.</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-1.5">
            <Label htmlFor="set-theme">Theme</Label>
            <SelectNative
              id="set-theme"
              value={themePref}
              onChange={(e) => {
                setThemePref(e.target.value);
                setTheme(e.target.value);
              }}
            >
              <option value="system">System default</option>
              <option value="light">Light</option>
              <option value="dark">Dark</option>
            </SelectNative>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="set-lang">Language</Label>
            <SelectNative
              id="set-lang"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
            >
              <option value="en">English</option>
              <option value="bn" disabled>
                বাংলা (Bangla — coming in Phase 2)
              </option>
            </SelectNative>
          </div>

          <div className="flex items-center justify-between rounded-lg border border-border p-4">
            <div>
              <p className="text-sm font-medium">Email notifications</p>
              <p className="text-xs text-muted-foreground">
                Receive tax rule updates and filing season reminders.
              </p>
            </div>
            <Switch checked={notifications} onCheckedChange={setNotifications} />
          </div>

          <Button onClick={onSave} disabled={saving}>
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
