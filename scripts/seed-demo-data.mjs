// Seeds realistic demo data (menu, tables, orders, reservations) for one tenant, so the admin
// dashboard isn't empty right after `create-admin-user.mjs`. Images are plain https URLs — the
// `images text[]` column and every renderer (PublicMenu.tsx, MenuShareDialog.tsx) just does
// `<img src={...}>`, no base64/CDN requirement, so a real URL works the same as a data URL.
//
// Run with: node --env-file=.env.local scripts/seed-demo-data.mjs <email>
//
// Idempotent-ish: categories/ingredients/tables use ON CONFLICT DO NOTHING (unique on
// tenant_id+name/label). Menu items, orders and reservations have no natural unique key, so the
// script refuses to run twice for the same tenant unless --force is passed (it would otherwise
// duplicate 30 menu items on a second run).

import pg from "pg";
import fs from "node:fs";

const { Pool } = pg;

const [email, ...rest] = process.argv.slice(2);
const force = rest.includes("--force");
if (!email) {
  console.error("Usage: node --env-file=.env.local scripts/seed-demo-data.mjs <email> [--force]");
  process.exit(1);
}

const connectionString = process.env.TENANT_DATABASE_URL;
if (!connectionString) {
  console.error("TENANT_DATABASE_URL is not set.");
  process.exit(1);
}

const pool = new Pool({ connectionString });

// Real dish photos (Wikimedia Commons, via its pageimages API — see update-dish-images.mjs),
// keyed by menu item name. Falls back to a stable picsum placeholder for any name not in the map.
const DISH_IMAGES = JSON.parse(fs.readFileSync(new URL("./dish-images.json", import.meta.url), "utf8"));

function img(name, seed) {
  return DISH_IMAGES[name] || `https://picsum.photos/seed/${seed}/640/480`;
}

const CATEGORIES = [
  "Starters & Soups",
  "Main Course",
  "Breads",
  "Biryani & Rice",
  "Desserts",
  "Beverages",
];

const ITEMS = [
  // Starters & Soups
  { cat: "Starters & Soups", name: "Paneer Tikka", price: 220, veg: true, tags: ["bestseller", "tandoor"], prep: 15,
    desc: "Char-grilled cottage cheese cubes marinated in yogurt and spices." },
  { cat: "Starters & Soups", name: "Chicken 65", price: 260, veg: false, tags: ["spicy"], prep: 18,
    desc: "Deep-fried spiced chicken, a South Indian classic." },
  { cat: "Starters & Soups", name: "Veg Spring Rolls", price: 180, veg: true, tags: ["starter"], prep: 12,
    desc: "Crispy rolls stuffed with julienned vegetables, served with chilli sauce." },
  { cat: "Starters & Soups", name: "Tomato Basil Soup", price: 140, veg: true, tags: ["soup"], prep: 10,
    desc: "Slow-simmered tomatoes with fresh basil and a touch of cream." },
  { cat: "Starters & Soups", name: "Chicken Manchow Soup", price: 180, veg: false, tags: ["soup", "spicy"], prep: 12,
    desc: "Indo-Chinese soup with shredded chicken, topped with crispy noodles." },

  // Main Course
  { cat: "Main Course", name: "Butter Chicken", price: 320, veg: false, tags: ["bestseller"], prep: 22,
    desc: "Tandoori chicken simmered in a rich tomato-butter gravy." },
  { cat: "Main Course", name: "Paneer Butter Masala", price: 260, veg: true, tags: ["bestseller"], prep: 18,
    desc: "Cottage cheese cubes in a creamy, mildly spiced tomato gravy." },
  { cat: "Main Course", name: "Dal Makhani", price: 220, veg: true, tags: ["comfort food"], prep: 20,
    desc: "Black lentils and kidney beans, slow-cooked overnight with butter and cream." },
  { cat: "Main Course", name: "Kadai Chicken", price: 300, veg: false, tags: ["spicy"], prep: 22,
    desc: "Chicken tossed with bell peppers in a freshly ground kadai masala." },
  { cat: "Main Course", name: "Palak Paneer", price: 240, veg: true, tags: ["healthy"], prep: 18,
    desc: "Cottage cheese cubes in a smooth, spiced spinach gravy." },
  { cat: "Main Course", name: "Chana Masala", price: 200, veg: true, tags: ["comfort food"], prep: 16,
    desc: "Chickpeas simmered in a tangy onion-tomato masala." },

  // Breads
  { cat: "Breads", name: "Butter Naan", price: 60, veg: true, tags: ["tandoor"], prep: 8, desc: "Leavened flatbread brushed with butter, baked in the tandoor." },
  { cat: "Breads", name: "Garlic Naan", price: 70, veg: true, tags: ["tandoor"], prep: 8, desc: "Naan topped with fresh chopped garlic and coriander." },
  { cat: "Breads", name: "Tandoori Roti", price: 40, veg: true, tags: ["tandoor", "healthy"], prep: 7, desc: "Whole-wheat flatbread baked fresh in the tandoor." },
  { cat: "Breads", name: "Lachha Paratha", price: 65, veg: true, tags: ["tandoor"], prep: 10, desc: "Multi-layered, flaky whole-wheat flatbread." },

  // Biryani & Rice
  { cat: "Biryani & Rice", name: "Hyderabadi Chicken Biryani", price: 320, veg: false, tags: ["bestseller", "spicy"], prep: 25,
    desc: "Fragrant basmati rice layered and dum-cooked with spiced chicken." },
  { cat: "Biryani & Rice", name: "Veg Biryani", price: 240, veg: true, tags: ["bestseller"], prep: 22,
    desc: "Basmati rice dum-cooked with mixed vegetables and whole spices." },
  { cat: "Biryani & Rice", name: "Jeera Rice", price: 160, veg: true, tags: [], prep: 12, desc: "Basmati rice tempered with cumin seeds and ghee." },
  { cat: "Biryani & Rice", name: "Egg Fried Rice", price: 200, veg: false, tags: [], prep: 14, desc: "Wok-tossed rice with scrambled eggs and spring onions." },

  // Desserts
  { cat: "Desserts", name: "Gulab Jamun", price: 90, veg: true, tags: ["dessert"], prep: 5, desc: "Soft milk-solid dumplings soaked in rose-flavoured sugar syrup." },
  { cat: "Desserts", name: "Rasmalai", price: 120, veg: true, tags: ["dessert"], prep: 5, desc: "Soft cottage cheese discs in saffron-cardamom milk." },
  { cat: "Desserts", name: "Chocolate Brownie", price: 160, veg: true, tags: ["dessert"], prep: 6, desc: "Warm fudgy brownie served with a scoop of vanilla ice cream." },
  { cat: "Desserts", name: "Gajar Ka Halwa", price: 140, veg: true, tags: ["dessert", "seasonal"], prep: 5, desc: "Slow-cooked grated carrot halwa with ghee, nuts and khoya." },

  // Beverages
  { cat: "Beverages", name: "Masala Chai", price: 50, veg: true, tags: ["beverage"], prep: 5, desc: "Spiced Indian tea brewed with milk and ginger." },
  { cat: "Beverages", name: "Cold Coffee", price: 130, veg: true, tags: ["beverage"], prep: 6, desc: "Blended chilled coffee topped with whipped cream." },
  { cat: "Beverages", name: "Fresh Lime Soda", price: 90, veg: true, tags: ["beverage", "healthy"], prep: 4, desc: "Fresh lime juice with soda, sweet or salted." },
  { cat: "Beverages", name: "Mango Lassi", price: 110, veg: true, tags: ["beverage"], prep: 5, desc: "Thick yogurt smoothie blended with ripe mango." },
  { cat: "Beverages", name: "Cappuccino", price: 140, veg: true, tags: ["beverage"], prep: 6, desc: "Espresso topped with steamed, frothed milk." },
  { cat: "Beverages", name: "Virgin Mojito", price: 150, veg: true, tags: ["beverage"], prep: 6, desc: "Mint, lime and soda over ice, alcohol-free." },
  { cat: "Beverages", name: "Filter Coffee", price: 70, veg: true, tags: ["beverage"], prep: 4, desc: "South Indian decoction coffee with frothed milk." },
];

const INGREDIENTS = [
  { name: "Paneer", unit: "kg", stock: 12, min: 3 },
  { name: "Chicken", unit: "kg", stock: 20, min: 5 },
  { name: "Butter", unit: "kg", stock: 8, min: 2 },
  { name: "Basmati Rice", unit: "kg", stock: 40, min: 10 },
  { name: "Tomato", unit: "kg", stock: 15, min: 5 },
  { name: "Onion", unit: "kg", stock: 18, min: 5 },
  { name: "Ginger-Garlic Paste", unit: "kg", stock: 4, min: 1 },
  { name: "Fresh Cream", unit: "l", stock: 6, min: 2 },
  { name: "Wheat Flour", unit: "kg", stock: 25, min: 8 },
  { name: "Mint Leaves", unit: "kg", stock: 2, min: 0.5 },
  { name: "Lemon", unit: "kg", stock: 5, min: 1 },
  { name: "Milk", unit: "l", stock: 20, min: 5 },
];

const TABLES = [
  { label: "T1", seats: 2, area: "Main Hall" },
  { label: "T2", seats: 4, area: "Main Hall" },
  { label: "T3", seats: 4, area: "Main Hall" },
  { label: "T4", seats: 6, area: "Main Hall" },
  { label: "T5", seats: 2, area: "Main Hall" },
  { label: "T6", seats: 4, area: "Main Hall" },
  { label: "T7", seats: 4, area: "Main Hall" },
  { label: "T8", seats: 8, area: "Main Hall" },
  { label: "P1", seats: 4, area: "Patio" },
  { label: "P2", seats: 2, area: "Patio" },
];

function randomOf(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}
function daysAgo(n, hour = 13, min = 0) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, min, 0, 0);
  return d;
}
function hoursFromNow(n) {
  const d = new Date();
  d.setHours(d.getHours() + n, 0, 0, 0);
  return d;
}

async function main() {
  const client = await pool.connect();
  try {
    const userRes = await client.query(
      `SELECT id, name FROM restaurant_cafe_management_os.users WHERE email = $1`,
      [email.trim().toLowerCase()],
    );
    if (userRes.rows.length === 0) {
      console.error(`No user found for ${email}. Create it first with create-admin-user.mjs.`);
      process.exit(1);
    }
    const tenantId = userRes.rows[0].id;
    const ownerName = userRes.rows[0].name;

    await client.query("BEGIN");
    await client.query("SELECT set_config('app.tenant_id', $1, true)", [tenantId]);

    if (!force) {
      const existing = await client.query(
        `SELECT count(*)::int AS n FROM restaurant_cafe_management_os.menu_items WHERE tenant_id = $1`,
        [tenantId],
      );
      if (existing.rows[0].n > 0) {
        console.log(
          `Tenant ${tenantId} already has ${existing.rows[0].n} menu items — skipping (pass --force to add more anyway).`,
        );
        await client.query("ROLLBACK");
        return;
      }
    }

    // 1. Business profile
    await client.query(
      `INSERT INTO restaurant_cafe_management_os.business_profile
         (tenant_id, business_name, phone, address, city, state, pincode, gstin, fssai_number, business_hours)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       ON CONFLICT (tenant_id) DO UPDATE SET
         business_name = EXCLUDED.business_name, phone = EXCLUDED.phone, address = EXCLUDED.address,
         city = EXCLUDED.city, state = EXCLUDED.state, pincode = EXCLUDED.pincode,
         gstin = EXCLUDED.gstin, fssai_number = EXCLUDED.fssai_number, business_hours = EXCLUDED.business_hours,
         updated_at = now()`,
      [
        tenantId,
        `${ownerName}'s Garden Bistro Café`,
        "+91 98765 43210",
        "142, MG Road, Indiranagar",
        "Bengaluru",
        "Karnataka",
        "560038",
        "29ABCDE1234F1Z5",
        "12345678901234",
        "Mon-Sun: 09:00 - 23:00",
      ],
    );

    // 2. Categories
    const categoryIds = {};
    for (let i = 0; i < CATEGORIES.length; i++) {
      const res = await client.query(
        `INSERT INTO restaurant_cafe_management_os.menu_categories (tenant_id, name, sort_order)
         VALUES ($1,$2,$3)
         ON CONFLICT (tenant_id, name) DO UPDATE SET sort_order = EXCLUDED.sort_order
         RETURNING id, name`,
        [tenantId, CATEGORIES[i], i],
      );
      categoryIds[res.rows[0].name] = res.rows[0].id;
    }

    // 3. Ingredients
    for (const ing of INGREDIENTS) {
      await client.query(
        `INSERT INTO restaurant_cafe_management_os.ingredients (tenant_id, name, unit, stock_quantity, min_stock_quantity)
         VALUES ($1,$2,$3,$4,$5)
         ON CONFLICT (tenant_id, name) DO NOTHING`,
        [tenantId, ing.name, ing.unit, ing.stock, ing.min],
      );
    }

    // 4. Menu items
    const menuItemIds = [];
    for (const item of ITEMS) {
      const slug = item.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const res = await client.query(
        `INSERT INTO restaurant_cafe_management_os.menu_items
           (tenant_id, category_id, name, description, price, images, is_veg, is_available, tags, prep_time_minutes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
         RETURNING id`,
        [
          tenantId,
          categoryIds[item.cat],
          item.name,
          item.desc,
          item.price,
          [img(item.name, slug)],
          item.veg,
          true,
          item.tags,
          item.prep,
        ],
      );
      menuItemIds.push({ id: res.rows[0].id, name: item.name, price: item.price });
    }
    console.log(`Inserted ${menuItemIds.length} menu items across ${CATEGORIES.length} categories.`);

    // 5. Dining tables (+ one QR code each, mirroring table-qr.ts's token shape)
    const tableIds = {};
    for (const t of TABLES) {
      const res = await client.query(
        `INSERT INTO restaurant_cafe_management_os.dining_tables (tenant_id, label, seats, area, status, sort_order)
         VALUES ($1,$2,$3,$4,'free',$5)
         ON CONFLICT (tenant_id, label) DO UPDATE SET seats = EXCLUDED.seats, area = EXCLUDED.area
         RETURNING id, label`,
        [tenantId, t.label, t.seats, t.area, TABLES.indexOf(t)],
      );
      tableIds[res.rows[0].label] = res.rows[0].id;
      await client.query(
        `INSERT INTO restaurant_cafe_management_os.table_qr_codes (tenant_id, table_id, token)
         VALUES ($1,$2,$3)
         ON CONFLICT (token) DO NOTHING`,
        [tenantId, res.rows[0].id, Buffer.from(`${tenantId}:${t.label}:${Math.random()}`).toString("base64url").slice(0, 20)],
      );
    }
    // A couple of tables set to reserved / cleaning so the floor plan shows a mix.
    await client.query(
      `UPDATE restaurant_cafe_management_os.dining_tables SET status = 'reserved' WHERE tenant_id = $1 AND label IN ('T5','P2')`,
      [tenantId],
    );
    await client.query(
      `UPDATE restaurant_cafe_management_os.dining_tables SET status = 'cleaning' WHERE tenant_id = $1 AND label = 'T7'`,
      [tenantId],
    );
    console.log(`Inserted ${TABLES.length} dining tables.`);

    // 6. Open table sessions (occupied tables) with one live order each
    const occupiedTables = ["T2", "T4", "P1"];
    let ordersInserted = 0;
    for (const label of occupiedTables) {
      const sessionRes = await client.query(
        `INSERT INTO restaurant_cafe_management_os.table_sessions (tenant_id, table_id, status, source, guest_count)
         VALUES ($1,$2,'open','qr',$3) RETURNING id`,
        [tenantId, tableIds[label], 2 + Math.floor(Math.random() * 4)],
      );
      const sessionId = sessionRes.rows[0].id;
      const picks = [randomOf(menuItemIds), randomOf(menuItemIds)];
      const total = picks.reduce((s, p) => s + p.price, 0);
      const orderRes = await client.query(
        `INSERT INTO restaurant_cafe_management_os.orders
           (tenant_id, customer_name, customer_phone, order_type, table_label, table_id, session_id, status, notes, total)
         VALUES ($1,$2,$3,'dine-in',$4,$5,$6,$7,'',$8)
         RETURNING id`,
        [
          tenantId,
          `Guest at ${label}`,
          `+91 9${Math.floor(100000000 + Math.random() * 899999999)}`,
          label,
          tableIds[label],
          sessionId,
          randomOf(["new", "preparing"]),
          total,
        ],
      );
      for (const p of picks) {
        await client.query(
          `INSERT INTO restaurant_cafe_management_os.order_items (tenant_id, order_id, menu_item_id, name, price, quantity)
           VALUES ($1,$2,$3,$4,$5,1)`,
          [tenantId, orderRes.rows[0].id, p.id, p.name, p.price],
        );
      }
      ordersInserted++;
    }

    // 7. Historical orders over the past week (takeaway + settled dine-in) for Reports/Overview
    const customerNames = ["Rahul Sharma", "Priya Nair", "Amit Verma", "Sneha Iyer", "Vikram Singh", "Ananya Rao", "Karthik Reddy", "Divya Menon"];
    const statuses = ["completed", "completed", "completed", "completed", "cancelled"];
    for (let i = 0; i < 12; i++) {
      const dayOffset = Math.floor(Math.random() * 7);
      const created = daysAgo(dayOffset, 11 + Math.floor(Math.random() * 10), Math.floor(Math.random() * 60));
      const itemCount = 1 + Math.floor(Math.random() * 3);
      const picks = Array.from({ length: itemCount }, () => randomOf(menuItemIds));
      const total = picks.reduce((s, p) => s + p.price, 0);
      const status = randomOf(statuses);
      const orderType = Math.random() > 0.4 ? "takeaway" : "dine-in";
      const preparingAt = status !== "new" ? new Date(created.getTime() + 3 * 60000) : null;
      const readyAt = status === "completed" ? new Date(created.getTime() + 18 * 60000) : null;
      const orderRes = await client.query(
        `INSERT INTO restaurant_cafe_management_os.orders
           (tenant_id, customer_name, customer_phone, order_type, table_label, status, notes, total, created_at, preparing_at, ready_at)
         VALUES ($1,$2,$3,$4,$5,$6,'',$7,$8,$9,$10)
         RETURNING id`,
        [
          tenantId,
          randomOf(customerNames),
          `+91 9${Math.floor(100000000 + Math.random() * 899999999)}`,
          orderType,
          orderType === "dine-in" ? randomOf(["T1", "T3", "T6", "T8"]) : null,
          status,
          total,
          created,
          preparingAt,
          readyAt,
        ],
      );
      for (const p of picks) {
        await client.query(
          `INSERT INTO restaurant_cafe_management_os.order_items (tenant_id, order_id, menu_item_id, name, price, quantity)
           VALUES ($1,$2,$3,$4,$5,1)`,
          [tenantId, orderRes.rows[0].id, p.id, p.name, p.price],
        );
      }
      ordersInserted++;
    }
    console.log(`Inserted ${ordersInserted} orders.`);

    // 8. Reservations — a mix of upcoming and past, website + staff
    const reservations = [
      { name: "Rahul Sharma", phone: "+91 98765 11111", size: 4, when: hoursFromNow(3), status: "confirmed", source: "website" },
      { name: "Priya Nair", phone: "+91 98765 22222", size: 2, when: hoursFromNow(5), status: "new", source: "website" },
      { name: "Office Offsite - Infosys", phone: "+91 98765 33333", size: 12, when: hoursFromNow(26), status: "confirmed", source: "staff" },
      { name: "Amit Verma", phone: "+91 98765 44444", size: 3, when: hoursFromNow(-28), status: "seated", source: "website" },
      { name: "Sneha Iyer", phone: "+91 98765 55555", size: 2, when: hoursFromNow(-52), status: "no-show", source: "website" },
      { name: "Vikram Singh", phone: "+91 98765 66666", size: 6, when: hoursFromNow(48), status: "new", source: "website" },
      { name: "Ananya Rao", phone: "+91 98765 77777", size: 2, when: hoursFromNow(-4), status: "declined", source: "staff" },
      { name: "Karthik Reddy", phone: "+91 98765 88888", size: 5, when: hoursFromNow(72), status: "confirmed", source: "staff" },
    ];
    for (const r of reservations) {
      await client.query(
        `INSERT INTO restaurant_cafe_management_os.reservations
           (tenant_id, customer_name, customer_phone, party_size, reserved_for, notes, status, source)
         VALUES ($1,$2,$3,$4,$5,'',$6,$7)`,
        [tenantId, r.name, r.phone, r.size, r.when, r.status, r.source],
      );
    }
    console.log(`Inserted ${reservations.length} reservations.`);

    await client.query("COMMIT");
    console.log(`\nDemo data seeded for tenant ${tenantId} (${email}).`);
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
