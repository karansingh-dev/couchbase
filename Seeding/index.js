import { cluster } from "./couchbase/client.js";
import { faker } from "@faker-js/faker";

const usersCount = 100000;
const productsCount = 100000;
const purchasesCount = 100000;

const BATCH_SIZE = 500;
const CONCURRENCY = 25;
const delay_time = 300;

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function upsertBatch(col, batch, concurrency = CONCURRENCY) {
  for (let i = 0; i < batch.length; i += concurrency) {
    const chunk = batch.slice(i, i + concurrency);
    await Promise.all(chunk.map((item) => col.upsert(item.id, item.doc)));
  }
}

async function seedSalesRepData(usersCount, productsCount, purchasesCount) {
  const bucket = cluster.bucket("sales_rep");
  const scope = bucket.scope("_default");

  const usersCol = scope.collection("_default");
  const productsCol = scope.collection("_default");
  const purchasesCol = scope.collection("_default");

  const users = [];
  const products = [];

  let batch = [];

  // users
  for (let i = 0; i < usersCount; i++) {
    const id = `user::${faker.string.uuid()}`;
    const doc = {
      type: "user",
      name: faker.person.fullName(),
      email: faker.internet.email(),
      region: faker.location.state(),
      createdAt: new Date().toISOString(),
    };

    users.push({ id });
    batch.push({ id, doc });

    if (batch.length === BATCH_SIZE) {
      await upsertBatch(usersCol, batch);
      batch = [];
      await delay(delay_time);
    }
  }

  if (batch.length) {
    await upsertBatch(usersCol, batch);
  }

  console.log(`${usersCount} users inserted`);
  batch = [];

  // products
  for (let i = 0; i < productsCount; i++) {
    const id = `product::${faker.string.uuid()}`;
    const doc = {
      type: "product",
      name: faker.commerce.productName(),
      price: Number(faker.commerce.price({ min: 100, max: 5000 })),
      category: faker.commerce.department(),
      createdAt: new Date().toISOString(),
    };

    products.push({ id, price: doc.price });
    batch.push({ id, doc });

    if (batch.length === BATCH_SIZE) {
      await upsertBatch(productsCol, batch);
      batch = [];
      await delay(delay_time);
    }
  }

  if (batch.length) {
    await upsertBatch(productsCol, batch);
  }

  console.log(`${productsCount} products inserted`);
  batch = [];

  // purchases
  for (let i = 0; i < purchasesCount; i++) {
    const user = faker.helpers.arrayElement(users);
    const product = faker.helpers.arrayElement(products);

    const id = `purchase::${faker.string.uuid()}`;
    const doc = {
      type: "purchase",
      userId: user.id,
      productId: product.id,
      quantity: faker.number.int({ min: 1, max: 10 }),
      totalAmount: product.price,
      purchasedAt: faker.date.recent({ days: 30 }).toISOString(),
    };

    batch.push({ id, doc });

    if (batch.length === BATCH_SIZE) {
      await upsertBatch(purchasesCol, batch);
      batch = [];
      await delay(delay_time);
    }
  }

  if (batch.length) {
    await upsertBatch(purchasesCol, batch);
  }

  console.log(`${purchasesCount} purchases inserted`);

  await cluster.close();
  console.log("Seeding complete");
}

seedSalesRepData(usersCount, productsCount, purchasesCount)
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exit(1);
  });
