/**
 * Idempotent seed script for TaxBD.
 * Run with: npx tsx seed/seed.ts
 *
 * Requires MONGODB_URI in env (defaults to mongodb://127.0.0.1:27017/taxbd).
 * Optionally reads SUPER_ADMIN_EMAIL & SUPER_ADMIN_PASSWORD to create the first Super Admin.
 */
import { MongoClient } from "mongodb";
import ay202627 from "./tax-rules/ay-2026-27.json";
import ay202728 from "./tax-rules/ay-2027-28.json";
import ay202829 from "./tax-rules/ay-2028-29.json";
import { DEFAULT_CONTENT_ITEMS } from "../src/lib/db/seed-data";

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/taxbd";
const dbName = new URL(MONGODB_URI).pathname.replace(/^\//, "") || "taxbd";

async function main() {
  const client = new MongoClient(MONGODB_URI);
  await client.connect();
  const db = client.db(dbName);

  console.log(`Connected to MongoDB database: ${dbName}`);

  // 1. Seed tax rules
  const rulesCol = db.collection("tax_rule_set");
  const ruleSets = [ay202627, ay202728, ay202829];

  for (const rule of ruleSets) {
    const existing = await rulesCol.findOne({
      assessmentYear: rule.assessmentYear,
      version: rule.version,
    });
    if (!existing) {
      await rulesCol.insertOne({
        ...rule,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
      console.log(`Seeded TaxRuleSet AY ${rule.assessmentYear} (v${rule.version})`);
    } else {
      console.log(`Skipped TaxRuleSet AY ${rule.assessmentYear} (already exists)`);
    }
  }

  // 2. Seed landing content items
  const contentCol = db.collection("content_item");
  const count = await contentCol.countDocuments();
  if (count === 0) {
    await contentCol.insertMany(
      DEFAULT_CONTENT_ITEMS.map((item) => ({
        type: item.type,
        data: item.data,
        order: item.order,
        published: item.published,
        createdAt: new Date(),
        updatedAt: new Date(),
      }))
    );
    console.log(`Seeded ${DEFAULT_CONTENT_ITEMS.length} content items.`);
  } else {
    console.log(`Skipped content items (${count} already exist).`);
  }

  // 3. Promote or note Super Admin
  const adminEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
  const adminPassword = process.env.SUPER_ADMIN_PASSWORD;

  if (adminEmail && adminPassword) {
    const usersCol = db.collection("user");
    const existingUser = await usersCol.findOne({ email: adminEmail });
    if (existingUser) {
      await usersCol.updateOne(
        { _id: existingUser._id },
        { $set: { role: "super_admin", status: "active", updatedAt: new Date() } }
      );
      console.log(`Promoted existing user ${adminEmail} to super_admin.`);
    } else {
      console.log(
        `No user found for ${adminEmail}. Creating via Better Auth API or register first and re-run seed.`
      );
    }
  } else {
    console.log(
      "SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set — skipped Super Admin step."
    );
  }

  await client.close();
  console.log("Seed completed.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
