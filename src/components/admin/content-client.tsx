"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import {
  deleteContentItemAction,
  saveContentItemAction,
} from "@/actions/admin";
import type { ContentItem } from "@/types/tax";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SelectNative } from "@/components/ui/select-native";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function ContentClient({ items }: { items: ContentItem[] }) {
  const router = useRouter();
  const [type, setType] = React.useState<"faq" | "testimonial" | "announcement">("faq");
  const [field1, setField1] = React.useState("");
  const [field2, setField2] = React.useState("");
  const [saving, setSaving] = React.useState(false);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!field1.trim()) return;
    setSaving(true);
    const data =
      type === "faq"
        ? { question: field1.trim(), answer: field2.trim() }
        : type === "testimonial"
        ? { quote: field1.trim(), author: field2.trim(), role: "Taxpayer" }
        : { text: field1.trim(), href: field2.trim() || "/calculator", cta: "Open" };

    const res = await saveContentItemAction({
      type,
      order: items.length + 1,
      published: true,
      data,
    });
    setSaving(false);
    if (res.ok) {
      toast.success("Content item saved");
      setField1("");
      setField2("");
      router.refresh();
    } else {
      toast.error(res.error || "Could not save content item");
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Delete this content item?")) return;
    const res = await deleteContentItemAction(id);
    if (res.ok) {
      toast.success("Item deleted");
      router.refresh();
    } else {
      toast.error(res.error || "Could not delete");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Landing Content</h1>
        <p className="text-sm text-muted-foreground">
          Manage FAQs, testimonials, and announcements displayed on the home page.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add Content Item</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleAdd} className="grid gap-4 sm:grid-cols-12 items-end">
            <div className="sm:col-span-3 space-y-1.5">
              <Label>Type</Label>
              <SelectNative
                value={type}
                onChange={(e) =>
                  setType(e.target.value as "faq" | "testimonial" | "announcement")
                }
              >
                <option value="faq">FAQ</option>
                <option value="testimonial">Testimonial</option>
                <option value="announcement">Announcement</option>
              </SelectNative>
            </div>
            <div className="sm:col-span-4 space-y-1.5">
              <Label>
                {type === "faq"
                  ? "Question"
                  : type === "testimonial"
                  ? "Quote"
                  : "Banner Text"}
              </Label>
              <Input
                value={field1}
                onChange={(e) => setField1(e.target.value)}
                required
              />
            </div>
            <div className="sm:col-span-3 space-y-1.5">
              <Label>
                {type === "faq"
                  ? "Answer"
                  : type === "testimonial"
                  ? "Author"
                  : "Link URL"}
              </Label>
              <Input value={field2} onChange={(e) => setField2(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <Button type="submit" disabled={saving} className="w-full">
                <Plus className="h-4 w-4" /> Add
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      <div className="space-y-3">
        {items.map((item) => (
          <Card key={item._id}>
            <CardContent className="flex items-start justify-between gap-4 pt-5">
              <div className="space-y-1">
                <Badge variant="outline">{item.type}</Badge>
                <p className="text-sm font-medium">
                  {String(
                    item.data.question || item.data.quote || item.data.text || ""
                  )}
                </p>
                <p className="text-xs text-muted-foreground">
                  {String(
                    item.data.answer || item.data.author || item.data.href || ""
                  )}
                </p>
              </div>
              <Button
                variant="ghost"
                size="icon"
                className="text-destructive"
                onClick={() => handleDelete(item._id)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
