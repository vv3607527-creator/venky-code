import assert from "node:assert/strict";
import { test } from "node:test";
import { deleteAccountState } from "../src/account-delete.ts";

test("account deletion closes every socket before clearing all stored state", async () => {
  const events: string[] = [];
  const stored = new Map<string, unknown>([
    ["devices", [{ id: "device-1" }, { id: "device-2" }]],
    ["other-state", { key: "value" }],
  ]);
  const sockets = [{ id: "socket-1" }, { id: "socket-2" }];

  await deleteAccountState(
    {
      getWebSockets: () => sockets,
      storage: {
        async deleteAll() {
          events.push("delete-all");
          stored.clear();
        },
      },
    },
    (socket, code, reason) => events.push(`close:${socket.id}:${code}:${reason}`),
  );

  assert.deepEqual(events, [
    "close:socket-1:4001:signed out",
    "close:socket-2:4001:signed out",
    "delete-all",
  ]);
  assert.equal(stored.size, 0);
});

test("account deletion clears in-memory buckets after deleteAll succeeds", async () => {
  const events: string[] = [];
  const buckets = new Map<string, { tokens: number; at: number }>([
    ["device-1", { tokens: 12, at: 1000 }],
    ["device-2", { tokens: 0, at: 1000 }],
  ]);

  await deleteAccountState(
    {
      getWebSockets: () => [{ id: "socket-1" }],
      storage: {
        async deleteAll() {
          events.push("delete-all");
        },
      },
    },
    (socket, code, reason) => events.push(`close:${socket.id}:${code}:${reason}`),
    () => {
      events.push("clear-buckets");
      buckets.clear();
    },
  );

  assert.deepEqual(events, [
    "close:socket-1:4001:signed out",
    "delete-all",
    "clear-buckets",
  ]);
  assert.equal(buckets.size, 0);

  buckets.set("device-1", { tokens: 5, at: 2000 });
  await assert.rejects(
    deleteAccountState(
      {
        getWebSockets: () => [],
        storage: {
          async deleteAll() {
            throw new Error("storage failure");
          },
        },
      },
      () => {},
      () => buckets.clear(),
    ),
    /storage failure/,
  );
  assert.equal(buckets.size, 1);
});
