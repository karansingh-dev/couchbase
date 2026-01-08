import couchbase from "couchbase";

export const cluster = await couchbase.connect("couchbase://localhost", {
  username: "Administrator",
  password: "password",
  timeout: 10000,
});
