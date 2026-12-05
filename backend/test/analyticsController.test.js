const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const VisitorSession = require("../models/visitorSessionModel");
const { getVisitorStats, trackVisitor } = require("../controllers/analyticsController");

const mockModel = (records, t) => {
  const originalMethods = {};
  for (const method of ["findOne", "updateOne", "create", "aggregate", "countDocuments"]) {
    originalMethods[method] = VisitorSession[method];
  }
  t.after(() => {
    for (const [method, original] of Object.entries(originalMethods)) {
      VisitorSession[method] = original;
    }
  });

  VisitorSession.findOne = async (filter) =>
    records.find(
      (record) =>
        (filter.visitorId === undefined || record.visitorId === filter.visitorId) &&
        (filter.userId === undefined || record.userId === filter.userId)
    ) || null;
  VisitorSession.updateOne = async (filter, update) => {
    const record = records.find((item) => String(item._id) === String(filter._id)) ||
      records.find((item) => item.userId === filter.userId);
    if (record) Object.assign(record, update.$set);
    return { modifiedCount: record ? 1 : 0 };
  };
  VisitorSession.create = async (record) => {
    if (records.some((item) => item.visitorId === record.visitorId || (
      record.userId && item.userId === record.userId
    ))) {
      const error = new Error("Duplicate visitor identity");
      error.code = 11000;
      throw error;
    }
    const created = { _id: `visitor-${records.length + 1}`, ...record };
    records.push(created);
    return created;
  };
};

const makeResponse = () => ({
  statusCode: null,
  body: null,
  status(code) {
    this.statusCode = code;
    return this;
  },
  json(body) {
    this.body = body;
    return this;
  },
  set() {},
});

const callTrackVisitor = async ({ visitorId, user } = {}) => {
  const res = makeResponse();
  let nextError;
  await trackVisitor(
    { body: { visitorId }, user },
    res,
    (error) => {
      nextError = error;
    }
  );
  if (nextError) throw nextError;
  return res;
};

describe("visitor identity tracking", () => {
  it("counts a returning guest only once", async (t) => {
    const records = [];
    mockModel(records, t);

    const visitorId = "11111111-1111-4111-8111-111111111111";
    await callTrackVisitor({ visitorId });
    await callTrackVisitor({ visitorId });

    assert.equal(records.length, 1);
    assert.equal(records[0].role, "guest");
    assert.equal(records[0].identityVersion, 2);
  });

  it("promotes a guest identity when the visitor signs in", async (t) => {
    const records = [{
      _id: "guest-identity",
      visitorId: "22222222-2222-4222-8222-222222222222",
      role: "guest",
      firstSeenAt: new Date("2025-01-01T00:00:00Z"),
      lastSeenAt: new Date("2025-01-01T00:00:00Z"),
    }];
    mockModel(records, t);

    await callTrackVisitor({
      visitorId: records[0].visitorId,
      user: { _id: "user-1", role: "user", isActive: true },
    });

    assert.equal(records.length, 1);
    assert.equal(records[0].userId, "user-1");
    assert.equal(records[0].role, "user");
  });

  it("merges another browser identity into the existing account", async (t) => {
    const accountFirstSeen = new Date("2025-01-02T00:00:00Z");
    const guestFirstSeen = new Date("2025-01-01T00:00:00Z");
    const records = [
      {
        _id: "account-identity",
        visitorId: "33333333-3333-4333-8333-333333333333",
        userId: "user-2",
        role: "user",
        identityVersion: 2,
        firstSeenAt: accountFirstSeen,
        lastSeenAt: accountFirstSeen,
      },
      {
        _id: "guest-identity",
        visitorId: "44444444-4444-4444-8444-444444444444",
        role: "guest",
        identityVersion: 2,
        firstSeenAt: guestFirstSeen,
        lastSeenAt: guestFirstSeen,
      },
    ];
    mockModel(records, t);

    await callTrackVisitor({
      visitorId: records[1].visitorId,
      user: { _id: "user-2", role: "moderator", isActive: true },
    });
    await callTrackVisitor({
      visitorId: records[1].visitorId,
      user: { _id: "user-2", role: "moderator", isActive: true },
    });

    assert.equal(records.length, 2);
    assert.equal(records[0].firstSeenAt.toISOString(), guestFirstSeen.toISOString());
    assert.equal(records[0].role, "moderator");
    assert.equal(records[1].mergedIntoUserId, "user-2");
  });

  it("groups signed-in roles together and excludes merged identities", async (t) => {
    const now = new Date();
    const bucket = new Date(now);
    bucket.setUTCMinutes(0, 0, 0);
    let matchFilter;
    const originalAggregate = VisitorSession.aggregate;
    const originalCountDocuments = VisitorSession.countDocuments;
    VisitorSession.aggregate = async (pipeline) => {
      matchFilter = pipeline[0].$match;
      return [
        { _id: { bucket, role: "guest" }, count: 2 },
        { _id: { bucket, role: "user" }, count: 3 },
        { _id: { bucket, role: "moderator" }, count: 4 },
        { _id: { bucket, role: "admin" }, count: 5 },
      ];
    };
    VisitorSession.countDocuments = async () => 14;
    t.after(() => {
      VisitorSession.aggregate = originalAggregate;
      VisitorSession.countDocuments = originalCountDocuments;
    });

    const res = makeResponse();
    let nextError;
    await getVisitorStats({ query: { range: "24h", timeZone: "UTC" } }, res, (error) => {
      nextError = error;
    });

    if (nextError) throw nextError;
    assert.equal(res.body.totalVisits, 14);
    assert.equal(res.body.series.reduce((sum, point) => sum + point.guest, 0), 2);
    assert.equal(res.body.series.reduce((sum, point) => sum + point.user, 0), 12);
    assert.equal("admin" in res.body.series[0], false);
    assert.equal("moderator" in res.body.series[0], false);
    assert.equal(matchFilter.identityVersion, 2);
    assert.deepEqual(matchFilter.mergedIntoUserId, { $exists: false });
  });

  it("builds every selected period on the browser's local time boundaries", async (t) => {
    const expectedCounts = {
      "1h": 13,
      "6h": 7,
      "12h": 13,
      "24h": 25,
      "7d": 8,
      "14d": 15,
      "30d": 31,
      "90d": 91,
      "6m": 184,
      "1y": 366,
    };
    const originalAggregate = VisitorSession.aggregate;
    const originalCountDocuments = VisitorSession.countDocuments;
    let pipeline;
    VisitorSession.aggregate = async (value) => {
      pipeline = value;
      return [];
    };
    VisitorSession.countDocuments = async () => 0;
    t.after(() => {
      VisitorSession.aggregate = originalAggregate;
      VisitorSession.countDocuments = originalCountDocuments;
    });

    const timeZone = "Asia/Dhaka";
    const formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    });

    for (const [range, count] of Object.entries(expectedCounts)) {
      const res = makeResponse();
      await getVisitorStats({ query: { range, timeZone } }, res, (error) => {
        if (error) throw error;
      });

      assert.equal(res.body.series.length, count, `${range} bucket count`);
      assert.equal(pipeline[1].$group._id.bucket.$dateTrunc.timezone, timeZone);
      const lastParts = Object.fromEntries(
        formatter
          .formatToParts(new Date(res.body.series.at(-1).timestamp))
          .filter(({ type }) => ["hour", "minute"].includes(type))
          .map(({ type, value }) => [type, Number(value)])
      );
      assert.equal(
        range === "1h" ? lastParts.minute % 5 : lastParts.minute,
        0,
        `${range} latest bucket minute`
      );
      if (["7d", "14d", "30d", "90d", "6m", "1y"].includes(range)) {
        assert.equal(lastParts.hour, 0, `${range} latest bucket hour`);
      }
    }
  });
});
