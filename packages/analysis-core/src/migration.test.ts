import { describe, expect, it } from "vitest";
import { classifyMigration } from "./migration.js";

describe("bounded migration classification", () => {
  const cases: Array<[string, string, "DESTRUCTIVE" | "UNCERTAIN" | "NONE", string[]]> = [
    ["unambiguous table drop", "DROP TABLE users;", "DESTRUCTIVE", ["DROP_OR_TRUNCATE"]],
    ["unambiguous truncate", "truncate table audit_log;", "DESTRUCTIVE", ["DROP_OR_TRUNCATE"]],
    ["column type change", "ALTER TABLE orders ALTER COLUMN total TYPE bigint;", "UNCERTAIN", ["ALTER_COLUMN_TYPE_OR_NULLABILITY"]],
    ["nullability change", "ALTER TABLE orders ALTER COLUMN total SET NOT NULL;", "UNCERTAIN", ["ALTER_COLUMN_TYPE_OR_NULLABILITY"]],
    ["rename", "ALTER TABLE orders RENAME COLUMN legacy TO modern;", "UNCERTAIN", ["RENAME"]],
    ["not null without default", "ALTER TABLE orders ADD COLUMN note text NOT NULL;", "UNCERTAIN", ["ADD_NOT_NULL_WITHOUT_DEFAULT"]],
    ["not null with default stays safe", "ALTER TABLE orders ADD COLUMN note text NOT NULL DEFAULT '';", "NONE", []],
    ["additive DDL stays safe", "CREATE TABLE t (id int); INSERT INTO t VALUES (1);", "NONE", []],
    ["commented-out drop is ignored", "-- DROP TABLE users;\nSELECT 1;", "NONE", []],
    ["drop inside a string literal is ignored", "INSERT INTO logs (message) VALUES ('DROP TABLE users');", "NONE", []],
    ["unsupported dialect statements stay unclassified", "VACUUM FULL users;", "NONE", []]
  ];

  for (const [name, sql, classification, labels] of cases) {
    it(name, () => expect(classifyMigration(sql)).toEqual({ classification, labels }));
  }

  it("bounds the scanned text so a late destructive statement cannot be inferred from unscanned bytes", () => {
    const padding = "-- padding\n".repeat(1_000);
    const beyondLimit = `${padding}DROP TABLE users;`;
    expect(classifyMigration(beyondLimit, 128).classification).toBe("NONE");
  });
});
