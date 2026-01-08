import { cluster } from "../couchbase/client.js";

const bucket = cluster.bucket("sales_rep");

const cm = bucket.collections();

await cm.createScope("_default");
// await cm.createCollection({ name: "users", scopeName: "app" });
// await cm.createCollection({ name: "products", scopeName: "app" });
// await cm.createCollection({ name: "purchases", scopeName: "app" });
