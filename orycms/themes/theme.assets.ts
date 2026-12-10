// Media library for the Theme Editor. Images can only come from this curated list or be a
// small uploaded raster image (data URL, validated again on the server); arbitrary URLs are
// rejected, so a customer site can't point at untrusted hosts. A real per-customer media
// library (object storage) is future work.

export interface MockAsset {
  id: string;
  label: string;
  url: string;
  kind: "photo" | "logo";
}

const u = (id: string, w = 1400) => `https://images.unsplash.com/photo-${id}?w=${w}&auto=format&fit=crop&q=75`;

export const MOCK_ASSETS: MockAsset[] = [
  { id: "road-porsche", label: "Car on open road", url: u("1503376780353-7e6692767b70", 1600), kind: "photo" },
  { id: "road-sunset", label: "Sports car at sunset", url: u("1568605117036-5fe5e7bab0b7", 1600), kind: "photo" },
  { id: "mustang", label: "Muscle car front", url: u("1494976388531-d1058494cdd8"), kind: "photo" },
  { id: "polo", label: "Hatchback (VW Polo)", url: u("1541899481282-d53bffe3c35d", 900), kind: "photo" },
  { id: "crv", label: "SUV in mountains", url: u("1519641471654-76ce0107ad1b", 900), kind: "photo" },
  { id: "bmw", label: "Blue sedan", url: u("1502877338535-766e1452684a", 900), kind: "photo" },
  { id: "enfield", label: "Motorbike on highway", url: u("1558981806-ec527fa84c39", 900), kind: "photo" },
  { id: "endeavour", label: "Large SUV in desert", url: u("1533473359331-0135ef1b58bf", 900), kind: "photo" },
  { id: "chauffeur", label: "Chauffeur at the wheel", url: u("1449965408869-eaa3f722e40d", 900), kind: "photo" },
  { id: "camaro", label: "Blue coupe in hills", url: u("1552519507-da3b142c6e3d", 900), kind: "photo" },
  { id: "white-suv", label: "White SUV, red rocks", url: u("1580273916550-e323be2ae537", 900), kind: "photo" },
  { id: "lake-trip", label: "Lake road trip", url: u("1476514525535-07fb3b4ae5f1", 1600), kind: "photo" },
  { id: "cafe-interior", label: "Bright café interior", url: u("1554118811-1e0d58224f24", 1600), kind: "photo" },
  { id: "cafe-industrial", label: "Industrial café hall", url: u("1555396273-367ea4eb4db5", 1600), kind: "photo" },
  { id: "cafe-wide", label: "Café dining room", url: u("1521017432531-fbd92d768814", 1600), kind: "photo" },
  { id: "restaurant-dark", label: "Evening restaurant", url: u("1517248135467-4c7edcad34c4", 1600), kind: "photo" },
  { id: "terrace", label: "Lakeside terrace", url: u("1559339352-11d035aa65de", 1600), kind: "photo" },
  { id: "fine-dining", label: "Plated dinner service", url: u("1414235077428-338989a2e8c0", 1200), kind: "photo" },
  { id: "spread", label: "Table spread from above", url: u("1504674900247-0877df9cc836", 1200), kind: "photo" },
  { id: "cafe-sign", label: "Café neon sign", url: u("1501339847302-ac426a4a7cbb", 1200), kind: "photo" },
  { id: "coffee-cheers", label: "Cappuccinos, cheers", url: u("1495474472287-4d71bcdd2085", 1200), kind: "photo" },
  { id: "latte-art", label: "Latte art", url: u("1509042239860-f550ce710b93", 900), kind: "photo" },
  { id: "pour-over", label: "Pour-over coffee", url: u("1442512595331-e89e73853f31", 900), kind: "photo" },
  { id: "coffee-beans", label: "Coffee beans", url: u("1447933601403-0c6688de566e", 1200), kind: "photo" },
  { id: "french-toast", label: "Blueberry French toast", url: u("1484723091739-30a097e8f929", 900), kind: "photo" },
  { id: "pancakes", label: "Pancake stack", url: u("1567620905732-2d1ec7ab7445", 900), kind: "photo" },
  { id: "buddha-bowl", label: "Buddha bowl", url: u("1512621776951-a57141f2eefd", 900), kind: "photo" },
  { id: "salmon-bowl", label: "Salmon bowl", url: u("1546069901-ba9599a7e63c", 900), kind: "photo" },
  { id: "curry", label: "Paneer curry", url: u("1585937421612-70a008356fbe", 900), kind: "photo" },
  { id: "pizza", label: "Wood-fired pizza", url: u("1513104890138-7c749659a591", 900), kind: "photo" },
  { id: "pizza-slices", label: "Pizza slices", url: u("1565299624946-b28f40a0ae38", 900), kind: "photo" },
  { id: "burger", label: "Smash burger", url: u("1572802419224-296b0aeee0d9", 900), kind: "photo" },
  { id: "steak-frites", label: "Steak frites", url: u("1600891964092-4316c288032e", 900), kind: "photo" },
  { id: "pasta", label: "Pasta salad", url: u("1473093295043-cdd812d0e601", 900), kind: "photo" },
  { id: "doughnuts", label: "Glazed doughnuts", url: u("1551024601-bec78aea704b", 900), kind: "photo" },
  { id: "gelato", label: "Gelato cone", url: u("1497034825429-c343d7c6a68f", 900), kind: "photo" },
  { id: "cake-chocolate", label: "Chocolate cake", url: u("1578985545062-69928b1d9587"), kind: "photo" },
  { id: "cake-raspberry", label: "Raspberry layer cake", url: u("1565958011703-44f9829ba187"), kind: "photo" },
  { id: "cake-coffee", label: "Coffee layer cake", url: u("1571115177098-24ec42ed204d"), kind: "photo" },
  { id: "panna-cotta", label: "Strawberry panna cotta", url: u("1488477181946-6428a0291777"), kind: "photo" },
  { id: "cupcakes", label: "Mint cupcakes", url: u("1486427944299-d1955d23e34d"), kind: "photo" },
  { id: "cookies", label: "Chocolate chip cookies", url: u("1558961363-fa8fdf82db35"), kind: "photo" },
  { id: "bread", label: "Rustic bread", url: u("1509440159596-0249088772ff"), kind: "photo" },
  { id: "croissants", label: "Croissants", url: u("1555507036-ab1f4038808a"), kind: "photo" },
  { id: "bakery-counter", label: "Bakery counter", url: u("1517433670267-08bbd4be890f"), kind: "photo" },
  { id: "brownie", label: "Brownie", url: u("1606313564200-e75d5e30476c"), kind: "photo" },
  { id: "burger-classic", label: "Burger", url: u("1568901346375-23c9450c58cd"), kind: "photo" },
  { id: "burger-double", label: "Double bacon burger", url: u("1553979459-d2229ba7433b"), kind: "photo" },
  { id: "burger-fresh", label: "Classic burger", url: u("1571091718767-18b5b1457add"), kind: "photo" },
  { id: "burger-dark", label: "Burger on black", url: u("1586190848861-99aa4a171e90"), kind: "photo" },
  { id: "burger-egg", label: "Burger with egg", url: u("1565299507177-b0ac66763828"), kind: "photo" },
  { id: "burger-pulled", label: "Pulled burger", url: u("1481070555726-e2fe8357725c"), kind: "photo" },
  { id: "pizza-neapolitan", label: "Neapolitan pizza", url: u("1574071318508-1cdbab80d002"), kind: "photo" },
  { id: "pizza-spinach", label: "Spinach & mozzarella pizza", url: u("1593560708920-61dd98c46a4e"), kind: "photo" },
  { id: "pizza-orange", label: "Pizza on orange", url: u("1604382354936-07c5d9983bd3"), kind: "photo" },
  { id: "ramen", label: "Ramen with eggs", url: u("1569718212165-3a8278d5f624"), kind: "photo" },
  { id: "ramen-bowl", label: "Ramen bowl", url: u("1617093727343-374698b1b08d"), kind: "photo" },
  { id: "noodles", label: "Stir-fried noodles", url: u("1612929633738-8fe44f7ec841"), kind: "photo" },
  { id: "noodles-chopsticks", label: "Noodles with chopsticks", url: u("1585032226651-759b368d7246"), kind: "photo" },
  { id: "shrimp-pasta", label: "Shrimp spaghetti", url: u("1563379926898-05f4575a45d8"), kind: "photo" },
  { id: "tea-bowl", label: "Tea", url: u("1571934811356-5cc061b6821f"), kind: "photo" },
  { id: "coffee-cups", label: "Coffee cups", url: u("1561336313-0bd5e0b27ec8"), kind: "photo" },
  { id: "tea-glass", label: "Tea by candlelight", url: u("1594631252845-29fc4cc8cde9"), kind: "photo" },
  { id: "tea-cup", label: "Tea cup", url: u("1597318181409-cf64d0b5d8a2"), kind: "photo" },
  { id: "paneer-tikka", label: "Paneer tikka", url: u("1567188040759-fb8a883dc6d8"), kind: "photo" },
  { id: "thali", label: "Thali", url: u("1546833999-b9f581a1996d"), kind: "photo" },
  { id: "samosa", label: "Samosas", url: u("1601050690597-df0568f70950"), kind: "photo" },
  { id: "curry-naan", label: "Curry with naan", url: u("1565557623262-b51c2513a641"), kind: "photo" },
  { id: "shakes", label: "Shakes", url: u("1505252585461-04db1eb84625"), kind: "photo" },
  { id: "fruit-bowl", label: "Fruit bowl", url: u("1490474418585-ba9bad8fd0ea"), kind: "photo" },
  { id: "salad", label: "Salad", url: u("1540420773420-3366772f4999"), kind: "photo" },
  { id: "spread", label: "Party spread", url: u("1600891964599-f61ba0e24092"), kind: "photo" },
  { id: "fruits", label: "Fresh produce", url: u("1606787366850-de6330128bfc"), kind: "photo" },
  { id: "sundae", label: "Chocolate sundae", url: u("1563805042-7684c019e1cb"), kind: "photo" },
  { id: "cones", label: "Ice cream cones", url: u("1501443762994-82bd5dace89a"), kind: "photo" },
  { id: "popsicles", label: "Berry popsicles", url: u("1488900128323-21503983a07e"), kind: "photo" },
  { id: "espresso", label: "Espresso portafilter", url: u("1511920170033-f8396924c348"), kind: "photo" },
  { id: "coffee-shop", label: "Coffee shop", url: u("1453614512568-c4024d13c247"), kind: "photo" },
  { id: "ribs", label: "Grilled ribs", url: u("1529193591184-b1d58069ecdd"), kind: "photo" },
  { id: "ribs-board", label: "Ribs on a board", url: u("1544025162-d76694265947"), kind: "photo" },
  { id: "skewers", label: "BBQ skewers", url: u("1555939594-58d7cb561ad1"), kind: "photo" },
  { id: "steak-sliced", label: "Sliced steak", url: u("1558030006-450675393462"), kind: "photo" },
  { id: "sandwich", label: "Grilled sandwich", url: u("1528735602780-2552fd46c7af"), kind: "photo" },
  { id: "orycms-logo", label: "OryCMS logo", url: "/orycms/orycmslogo.png", kind: "logo" },
  { id: "favicon", label: "Oryntic mark", url: "/favicon.png", kind: "logo" },
];

/** Uploaded images are kept in the browser as data URLs, capped to keep local storage small. */
export const MAX_UPLOAD_BYTES = 300 * 1024;

/** Library images match by address, ignoring size/quality query params (?w=…&q=…). */
const baseOf = (url: string) => url.split("?")[0];
const LIBRARY = new Set(MOCK_ASSETS.map((a) => baseOf(a.url)));

export function isAllowedAsset(url: string): boolean {
  if (LIBRARY.has(baseOf(url))) return true;
  // Small uploaded raster images (data URLs) from the editor's upload control. SVG is not
  // accepted: customer images are published on public websites.
  return /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(url) && url.length <= MAX_UPLOAD_BYTES * 1.4;
}
