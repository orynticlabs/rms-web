import pg from "pg";
import fs from "node:fs";

const { Pool } = pg;
const email = process.argv[2];
if (!email) {
  console.error("Usage: node --env-file=.env.local update-dish-images.mjs <email>");
  process.exit(1);
}

const images = JSON.parse(fs.readFileSync(new URL("./dish-images.json", import.meta.url), "utf8"));

const connectionString = process.env.TENANT_DATABASE_URL;
const pool = new Pool({ connectionString });

async function main() {
  const client = await pool.connect();
  try {
    const userRes = await client.query(`SELECT id FROM restaurant_cafe_management_os.users WHERE email = $1`, [
      email.trim().toLowerCase(),
    ]);
    if (userRes.rows.length === 0) {
      console.error(`No user found for ${email}`);
      process.exit(1);
    }
    const tenantId = userRes.rows[0].id;
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);

    let updated = 0;
    for (const [name, url] of Object.entries(images)) {
      if (!url) continue;
      const res = await client.query(
        `UPDATE restaurant_cafe_management_os.menu_items SET images = $1, updated_at = now()
         WHERE tenant_id = $2 AND name = $3`,
        [[url], tenantId, name],
      );
      if (res.rowCount > 0) updated++;
      else console.error(`No menu item matched: ${name}`);
    }
    await client.query("COMMIT");
    console.log(`Updated images for ${updated} menu items.`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
