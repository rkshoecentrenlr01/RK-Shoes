import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import XLSX from "xlsx";

dotenv.config({ path: path.resolve(process.cwd(), ".env") });

const INPUT_XLSX =
  "C:\\Users\\akash.gunasekar\\Downloads\\RK-Shoes-Catalog-Backup-2026-12-24.xlsx";
const OUTPUT_XLSX = path.resolve(
  process.cwd(),
  "docs",
  "client-products-ready.xlsx"
);
const CACHE_PATH =
  "C:\\Users\\akash.gunasekar\\.gemini\\antigravity-cli\\brain\\fe0b6141-6b50-410a-bb3a-2156778fd266\\scratch\\client_cloudinary_cache.json";

const CLOUD_NAME = (process.env.CLOUDINARY_CLOUD_NAME || "").trim();
const API_KEY = (process.env.CLOUDINARY_API_KEY || "").trim();
const API_SECRET = (process.env.CLOUDINARY_API_SECRET || "").trim();
const FOLDER = "rk-shoes/products";
const CONCURRENCY = 6;

if (!CLOUD_NAME || !API_KEY || !API_SECRET) {
  console.error(
    "Missing CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, or CLOUDINARY_API_SECRET in .env"
  );
  process.exit(1);
}

if (CLOUD_NAME === "dewberfrg") {
  console.error(
    "ABORT: CLOUDINARY_CLOUD_NAME in .env is still the old account (dewberfrg). Update .env with the new client Cloudinary credentials first."
  );
  process.exit(1);
}

function sanitizePublicId(str) {
  return String(str)
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

function stripTransformForCleanFetch(url) {
  // Fetch the original PNG cleanly from old Cloudinary when possible
  return String(url).replace("/upload/w_800,f_auto,q_auto/", "/upload/");
}

function applyCloudinaryTransform(secureUrl) {
  if (!secureUrl || !secureUrl.includes("/upload/")) return secureUrl;
  if (secureUrl.includes("/upload/w_800,f_auto,q_auto/")) return secureUrl;
  return secureUrl.replace("/upload/", "/upload/w_800,f_auto,q_auto/");
}

function loadCache() {
  try {
    if (fs.existsSync(CACHE_PATH)) {
      return JSON.parse(fs.readFileSync(CACHE_PATH, "utf8"));
    }
  } catch {
    // ignore corrupt cache
  }
  return {};
}

function saveCache(cache) {
  try {
    fs.mkdirSync(path.dirname(CACHE_PATH), { recursive: true });
    fs.writeFileSync(CACHE_PATH, JSON.stringify(cache, null, 2), "utf8");
  } catch {
    // non-fatal
  }
}

async function migrateImageUrl(sourceUrl, publicId, attempt = 1) {
  const timestamp = Math.floor(Date.now() / 1000);
  const paramsToSign = `folder=${FOLDER}&overwrite=true&public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`;
  const signature = crypto
    .createHash("sha1")
    .update(paramsToSign)
    .digest("hex");

  const form = new FormData();
  form.append("file", stripTransformForCleanFetch(sourceUrl));
  form.append("api_key", API_KEY);
  form.append("timestamp", String(timestamp));
  form.append("folder", FOLDER);
  form.append("public_id", publicId);
  form.append("overwrite", "true");
  form.append("signature", signature);

  const endpoint = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/upload`;
  const res = await fetch(endpoint, { method: "POST", body: form });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    if (attempt < 3) {
      await new Promise((r) => setTimeout(r, 900 * attempt));
      return migrateImageUrl(sourceUrl, publicId, attempt + 1);
    }
    throw new Error(
      `Cloudinary upload failed (${res.status}) for ${publicId}: ${errText}`
    );
  }

  const data = await res.json();
  return applyCloudinaryTransform(data.secure_url);
}

async function main() {
  if (!fs.existsSync(INPUT_XLSX)) {
    console.error("Backup Excel not found:", INPUT_XLSX);
    process.exit(1);
  }

  console.log(`Target NEW Cloudinary cloudName: ${CLOUD_NAME}`);
  const wb = XLSX.readFile(INPUT_XLSX);
  const rows = XLSX.utils.sheet_to_json(wb.Sheets[wb.SheetNames[0]], {
    defval: "",
  });

  const tasks = [];
  const rowImagePlans = rows.map((row) => {
    const sku = String(row.sku || "").trim().toUpperCase();
    const safeSku = sanitizePublicId(sku) || "ITEM";
    const urls = String(row.images || "")
      .split("|")
      .map((u) => u.trim())
      .filter(Boolean);

    const entries = urls.map((sourceUrl, idx) => {
      const publicId = `${safeSku}-${idx + 1}`;
      const task = { sku, sourceUrl, publicId, newUrl: "" };
      tasks.push(task);
      return task;
    });

    return { row, entries };
  });

  console.log(`Rows to migrate: ${rows.length} | Total images: ${tasks.length}`);

  const cache = loadCache();
  let completed = 0;
  let migratedNew = 0;
  let cachedHits = 0;
  let cursor = 0;

  async function worker() {
    while (cursor < tasks.length) {
      const idx = cursor++;
      const task = tasks[idx];
      const key = `${CLOUD_NAME}::${task.publicId}::${task.sourceUrl}`;

      if (cache[key]) {
        task.newUrl = cache[key];
        cachedHits++;
      } else {
        const url = await migrateImageUrl(task.sourceUrl, task.publicId);
        task.newUrl = url;
        cache[key] = url;
        migratedNew++;
        if (migratedNew % 25 === 0) {
          saveCache(cache);
        }
      }

      completed++;
      if (completed % 25 === 0 || completed === tasks.length) {
        console.log(
          `Progress: ${completed}/${tasks.length} (uploaded: ${migratedNew}, cached: ${cachedHits})`
        );
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));
  saveCache(cache);

  const outputRows = rowImagePlans.map(({ row, entries }) => ({
    sku: String(row.sku || "").trim().toUpperCase(),
    name: String(row.name || "").trim(),
    brand: String(row.brand || "Others").trim(),
    category: String(row.category || "Mens").trim(),
    tags: String(row.tags || row.category || "Mens").trim(),
    sizeRange: String(row.sizeRange || "6 - 10").trim(),
    mrp: row.mrp !== "" && Number(row.mrp) > 0 ? Math.round(Number(row.mrp)) : "",
    colors: String(row.colors || "Standard").trim(),
    status: String(row.status || "AVAILABLE").trim(),
    images: entries.map((e) => e.newUrl).join("|"),
    description: String(row.description || "").trim(),
  }));

  const outWb = XLSX.utils.book_new();
  const sheet = XLSX.utils.json_to_sheet(outputRows);
  XLSX.utils.book_append_sheet(outWb, sheet, "Products_Ready");
  fs.mkdirSync(path.dirname(OUTPUT_XLSX), { recursive: true });
  XLSX.writeFile(outWb, OUTPUT_XLSX);

  console.log(`\nDONE! Saved: ${OUTPUT_XLSX}`);
  console.log(`Total SKUs: ${outputRows.length} | Total images migrated: ${tasks.length}`);
}

main().catch((err) => {
  console.error("FATAL:", err);
  process.exit(1);
});
