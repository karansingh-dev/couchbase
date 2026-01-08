import couchbase from "couchbase";
import { faker } from "@faker-js/faker";
import pLimit from "p-limit";

const CONCURRENCY = 40;
const limit = pLimit(CONCURRENCY);

const usersCount = 100000;
const productsCount = 100000;
const purchasesCount = 100000;

const cluster = await couchbase.connect("couchbase://127.0.0.1", {
  username: "Administrator",
  password: "password",
  kvTimeout: 5000,
  compression: false,
});

const bucket = cluster.bucket("sales_rep");
const collection = bucket.defaultCollection();

const users = [];
const products = [];

//  USERS
for (let i = 0; i < usersCount; i++) {
  const id = `user::${faker.string.uuid()}`;
  const doc = {
    type: "users",
    name: faker.person.fullName(),
    email: faker.internet.email(),
    region: faker.location.state(),
    createdAt: new Date().toISOString(),
  };

  users.push({ id });

  await limit(() => collection.upsert(id, doc));
}

console.log(`${usersCount} users inserted`);

// PRODUCTS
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

  await limit(() => collection.upsert(id, doc));
}

console.log(`${productsCount} products inserted`);

// PURCHASES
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

  await limit(() => collection.upsert(id, doc));
}

console.log(`${purchasesCount} purchases inserted`);

await cluster.close();
console.log("Seeding complete");
