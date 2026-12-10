import { describe, it, expect, vi } from "vitest";
import request from "supertest";
import express from "express";
import { makeVerifyFirebaseToken, VerifyIdToken } from "../src/middleware/verifyFirebaseToken";
import requireBrownEmail from "../src/middleware/requireBrownEmail";

function makeApp(verifyIdToken: VerifyIdToken) {
  const app = express();
  const verifyMiddleware = makeVerifyFirebaseToken(verifyIdToken);

  app.get("/protected", verifyMiddleware, requireBrownEmail, (req: any, res: any) => {
    res.status(200).json(req.user);
  });

  return app;
}

describe("auth middleware", () => {
  it("no auth header -> 401, verifyIdToken not called", async () => {
    const verifyIdToken = vi.fn();
    const app = makeApp(verifyIdToken);

    const res = await request(app).get("/protected");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "A Firebase ID token is required" });
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it('"Token abc" header -> 401', async () => {
    const verifyIdToken = vi.fn();
    const app = makeApp(verifyIdToken);

    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Token abc");

    expect(res.status).toBe(401);
    expect(res.body).toEqual({ error: "A Firebase ID token is required" });
    expect(verifyIdToken).not.toHaveBeenCalled();
  });

  it("valid verified @brown.edu -> 200, body has the uid, verifyIdToken called with 'abc'", async () => {
    const verifyIdToken: VerifyIdToken = vi.fn().mockResolvedValue({
      uid: "user123",
      email: "jcarberry@brown.edu",
      email_verified: true,
    });
    const app = makeApp(verifyIdToken);

    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer abc");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      uid: "user123",
      email: "jcarberry@brown.edu",
      emailVerified: true,
      displayName: "",
    });
    expect(verifyIdToken).toHaveBeenCalledWith("abc");
  });

  it("verified @gmail.com -> 403", async () => {
    const verifyIdToken: VerifyIdToken = vi.fn().mockResolvedValue({
      uid: "user123",
      email: "jcarberry@gmail.com",
      email_verified: true,
    });
    const app = makeApp(verifyIdToken);

    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer abc");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: "A verified @brown.edu account is required",
    });
  });

  it("unverified @brown.edu -> 403", async () => {
    const verifyIdToken: VerifyIdToken = vi.fn().mockResolvedValue({
      uid: "user123",
      email: "jcarberry@brown.edu",
      email_verified: false,
    });
    const app = makeApp(verifyIdToken);

    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer abc");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: "A verified @brown.edu account is required",
    });
  });

  it('"jcarberry@brown.edu.evil.com" -> 403', async () => {
    const verifyIdToken: VerifyIdToken = vi.fn().mockResolvedValue({
      uid: "user123",
      email: "jcarberry@brown.edu.evil.com",
      email_verified: true,
    });
    const app = makeApp(verifyIdToken);

    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer abc");

    expect(res.status).toBe(403);
    expect(res.body).toEqual({
      error: "A verified @brown.edu account is required",
    });
  });

  it('"jcarberry@BROWN.EDU" verified -> 200', async () => {
    const verifyIdToken: VerifyIdToken = vi.fn().mockResolvedValue({
      uid: "user123",
      email: "jcarberry@BROWN.EDU",
      email_verified: true,
    });
    const app = makeApp(verifyIdToken);

    const res = await request(app)
      .get("/protected")
      .set("Authorization", "Bearer abc");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      uid: "user123",
      email: "jcarberry@BROWN.EDU",
      emailVerified: true,
      displayName: "",
    });
  });
  it("returns 401 when the token fails verification", async () => {
    const verifyIdToken = vi.fn().mockRejectedValue(new Error("expired"));
    await request(makeApp(verifyIdToken))
      .get("/protected")
      .set("Authorization", "Bearer bad-token")
      .expect(401);
    expect(verifyIdToken).toHaveBeenCalledWith("bad-token");
  });
});
