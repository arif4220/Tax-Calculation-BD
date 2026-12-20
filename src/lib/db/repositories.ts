import { ObjectId } from "mongodb";
import { getCollection } from "@/lib/db/mongo";
import { DEFAULT_ACTIVE_RULE, DEFAULT_TAX_RULES } from "@/lib/tax/default-rules";
import { DEFAULT_CONTENT_ITEMS } from "@/lib/db/seed-data";
import type {
  AuditLog,
  ContentItem,
  SavedCalculation,
  TaxRuleSet,
} from "@/types/tax";

function serializeId(id: unknown): string {
  if (!id) return "";
  if (typeof id === "string") return id;
  if (id instanceof ObjectId) return id.toHexString();
  return String(id);
}

export function normalizeObjectId(id: string): ObjectId | string {
  return ObjectId.isValid(id) && id.length === 24 ? new ObjectId(id) : id;
}

export async function getPublishedTaxRules(): Promise<TaxRuleSet[]> {
  try {
    const col = await getCollection("tax_rule_set");
    const docs = await col
      .find({ status: "published" })
      .sort({ assessmentYear: -1, version: -1 })
      .toArray();

    if (docs.length === 0) {
      return DEFAULT_TAX_RULES.filter((r) => r.status === "published");
    }

    return docs.map((d) => ({
      ...(d as unknown as TaxRuleSet),
      _id: serializeId(d._id),
    }));
  } catch {
    return DEFAULT_TAX_RULES.filter((r) => r.status === "published");
  }
}

export async function getAllTaxRules(): Promise<TaxRuleSet[]> {
  try {
    const col = await getCollection("tax_rule_set");
    const docs = await col
      .find({})
      .sort({ assessmentYear: -1, version: -1 })
      .toArray();

    if (docs.length === 0) {
      return DEFAULT_TAX_RULES;
    }

    return docs.map((d) => ({
      ...(d as unknown as TaxRuleSet),
      _id: serializeId(d._id),
    }));
  } catch {
    return DEFAULT_TAX_RULES;
  }
}

export async function getActiveRuleForYear(
  assessmentYear?: string
): Promise<TaxRuleSet> {
  const published = await getPublishedTaxRules();
  if (assessmentYear) {
    const match = published.find((r) => r.assessmentYear === assessmentYear);
    if (match) return match;
  }
  return published[0] ?? DEFAULT_ACTIVE_RULE;
}

export async function getPublishedContent(
  type?: ContentItem["type"]
): Promise<ContentItem[]> {
  const fallback = DEFAULT_CONTENT_ITEMS.filter(
    (c) => c.published && (!type || c.type === type)
  ).map((c) => ({
    ...c,
    createdAt: "2026-07-01T00:00:00.000Z",
    updatedAt: "2026-07-01T00:00:00.000Z",
  }));

  try {
    const col = await getCollection("content_item");
    const filter = type ? { type, published: true } : { published: true };
    const docs = await col.find(filter).sort({ order: 1, createdAt: 1 }).toArray();
    if (docs.length === 0) return fallback;
    return docs.map((d) => ({
      _id: serializeId(d._id),
      type: d.type as ContentItem["type"],
      data: (d.data || {}) as ContentItem["data"],
      order: Number(d.order || 0),
      published: Boolean(d.published),
      createdAt: d.createdAt ? new Date(d.createdAt as string | Date).toISOString() : "",
      updatedAt: d.updatedAt ? new Date(d.updatedAt as string | Date).toISOString() : "",
    }));
  } catch {
    return fallback;
  }
}

export async function getPublicStats(): Promise<{
  totalUsers: number;
  totalCalculations: number;
  assessmentYears: number;
}> {
  try {
    const [usersCol, calcsCol, rulesCol] = await Promise.all([
      getCollection("user"),
      getCollection("calculation"),
      getCollection("tax_rule_set"),
    ]);
    const [totalUsers, totalCalculations, years] = await Promise.all([
      usersCol.countDocuments({ status: { $ne: "deleted" } }),
      calcsCol.countDocuments({}),
      rulesCol.distinct("assessmentYear", { status: "published" }),
    ]);
    return {
      totalUsers,
      totalCalculations,
      assessmentYears: Math.max(years.length, 2),
    };
  } catch {
    return {
      totalUsers: 0,
      totalCalculations: 0,
      assessmentYears: 2,
    };
  }
}

export async function getUserCalculations(
  userId: string
): Promise<SavedCalculation[]> {
  try {
    const col = await getCollection("calculation");
    const docs = await col
      .find({ userId })
      .sort({ createdAt: -1 })
      .toArray();
    return docs.map((d) => ({
      ...(d as unknown as SavedCalculation),
      _id: serializeId(d._id),
      createdAt: d.createdAt ? new Date(d.createdAt as string | Date).toISOString() : "",
      updatedAt: d.updatedAt ? new Date(d.updatedAt as string | Date).toISOString() : "",
    }));
  } catch {
    return [];
  }
}

export async function getUserCalculationById(
  userId: string,
  id: string
): Promise<SavedCalculation | null> {
  try {
    const col = await getCollection("calculation");
    const doc = await col.findOne({
      _id: normalizeObjectId(id) as ObjectId,
      userId,
    });
    if (!doc) return null;
    return {
      ...(doc as unknown as SavedCalculation),
      _id: serializeId(doc._id),
      createdAt: doc.createdAt ? new Date(doc.createdAt as string | Date).toISOString() : "",
      updatedAt: doc.updatedAt ? new Date(doc.updatedAt as string | Date).toISOString() : "",
    };
  } catch {
    return null;
  }
}

export async function writeAuditLog(entry: {
  actorId: string;
  actorEmail?: string;
  action: string;
  entity: string;
  entityId?: string;
  meta?: Record<string, unknown>;
  ip?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    const col = await getCollection("audit_log");
    await col.insertOne({
      ...entry,
      createdAt: new Date(),
    });
  } catch {
    // Non-fatal: never crash primary flow on audit write failure
  }
}

export async function getRecentAuditLogs(limit = 100): Promise<AuditLog[]> {
  try {
    const col = await getCollection("audit_log");
    const docs = await col
      .find({})
      .sort({ createdAt: -1 })
      .limit(limit)
      .toArray();
    return docs.map((d) => ({
      _id: serializeId(d._id),
      actorId: String(d.actorId || ""),
      actorEmail: d.actorEmail ? String(d.actorEmail) : undefined,
      action: String(d.action || ""),
      entity: String(d.entity || ""),
      entityId: d.entityId ? String(d.entityId) : undefined,
      meta: (d.meta || {}) as Record<string, unknown>,
      ip: d.ip ? String(d.ip) : undefined,
      userAgent: d.userAgent ? String(d.userAgent) : undefined,
      createdAt: d.createdAt ? new Date(d.createdAt as string | Date).toISOString() : "",
    }));
  } catch {
    return [];
  }
}
