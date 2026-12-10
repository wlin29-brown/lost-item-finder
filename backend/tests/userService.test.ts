import {describe,it,expect,vi} from "vitest";
import {upsertUser, type GetUserDoc} from "../src/services/userService";

function makeFakeDoc(data: unknown, setMock: ReturnType<typeof vi.fn>) {
  return {
    get: async () => ({ exists: data !== undefined, data: () => data }),
    set: setMock,
  };
}

function makeGetDoc(fakeDoc: ReturnType<typeof makeFakeDoc>): GetUserDoc {
  return vi.fn(async () => fakeDoc);
}

describe("upsertUser", () => {
  it("new user -> set called once with uid/email/displayName and an ISO createdAt; returns that user", async () => {
    const setMock = vi.fn();
    const getDoc = makeGetDoc(makeFakeDoc(undefined, setMock));
    const input = { uid: "u1", email: "a@b.com", displayName: "Al" };
    const user = await upsertUser(input, getDoc);
    expect(setMock).toHaveBeenCalledTimes(1);
    const call = setMock.mock.calls[0];
    expect(call[0].uid).toBe("u1");
    expect(call[0].email).toBe("a@b.com");
    expect(call[0].displayName).toBe("Al");
    expect(call[0].createdAt).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    expect(user).toEqual({ uid: "u1", email: "a@b.com", displayName: "Al", createdAt: call[0].createdAt });
  });

  it("existing user -> set called with { email, displayName } and { merge: true }; returned createdAt is the stored one", async () => {
    const setMock = vi.fn();
    const stored = { uid: "u1", displayName: "Old", email: "old@x.com", createdAt: "2025-01-01T00:00:00.000Z" };
    const getDoc = makeGetDoc(makeFakeDoc(stored, setMock));
    const input = { uid: "u1", email: "new@x.com", displayName: "New" };
    const user = await upsertUser(input, getDoc);
    expect(setMock).toHaveBeenCalledTimes(1);
    expect(setMock.mock.calls[0][0]).toEqual({ email: "new@x.com", displayName: "New" });
    expect(setMock.mock.calls[0][1]).toEqual({ merge: true });
    expect(user.createdAt).toBe("2025-01-01T00:00:00.000Z");
    expect(user.email).toBe("new@x.com");
    expect(user.displayName).toBe("New");
  });

  it("set rejects -> upsertUser rejects", async () => {
    const setMock = vi.fn();
    const getDoc = makeGetDoc(makeFakeDoc(undefined, setMock));
    setMock.mockRejectedValueOnce(new Error("boom"));
    const input = { uid: "u1", email: "a@b.com", displayName: "Al" };
    await expect(upsertUser(input, getDoc)).rejects.toThrow("boom");
  });
});
