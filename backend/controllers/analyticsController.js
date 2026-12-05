const VisitorSession = require("../models/visitorSessionModel");
const VisitorSnapshot = require("../models/visitorSnapshotModel");

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const FIVE_MINUTES_MS = 5 * 60 * 1000;
const ROLES = ["guest", "user", "moderator", "admin"];
const RANGES = {
  "1h": { count: 13, stepMs: FIVE_MINUTES_MS, unit: "5min", format: "%Y-%m-%dT%H:%M" },
  "6h": { count: 7, stepMs: HOUR_MS, unit: "hour", format: "%Y-%m-%dT%H" },
  "12h": { count: 13, stepMs: HOUR_MS, unit: "hour", format: "%Y-%m-%dT%H" },
  "24h": { count: 25, stepMs: HOUR_MS, unit: "hour", format: "%Y-%m-%dT%H" },
  "7d": { count: 8, stepMs: DAY_MS, unit: "day", format: "%Y-%m-%d" },
  "14d": { count: 15, stepMs: DAY_MS, unit: "day", format: "%Y-%m-%d" },
  "30d": { count: 31, stepMs: DAY_MS, unit: "day", format: "%Y-%m-%d" },
  "90d": { count: 91, stepMs: DAY_MS, unit: "day", format: "%Y-%m-%d" },
  "6m": { count: 184, stepMs: DAY_MS, unit: "day", format: "%Y-%m-%d" },
  "1y": { count: 366, stepMs: DAY_MS, unit: "day", format: "%Y-%m-%d" },
};

const trackVisitor = async (req, res, next) => {
  try {
    const { visitorId } = req.body;
    if (
      typeof visitorId !== "string" ||
      !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(visitorId)
    ) {
      return res.status(400).json({
        success: false,
        message: "A valid visitor session ID is required",
      });
    }

    const now = new Date();
    const role =
      req.user?.isActive && ROLES.includes(req.user.role) ? req.user.role : "guest";
    const update = {
      $set: { role, lastSeenAt: now },
      $setOnInsert: { firstSeenAt: now },
    };

    try {
      await VisitorSession.updateOne({ visitorId }, update, { upsert: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
      await VisitorSession.updateOne({ visitorId }, { $set: { role, lastSeenAt: now } });
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

const getVisitorStats = async (req, res, next) => {
  try {
    const range = RANGES[req.query.range] ? req.query.range : "24h";
    const settings = RANGES[range];
    const now = new Date();
    const endBucket = new Date(now);
    if (settings.unit === "5min") {
      endBucket.setUTCMinutes(Math.floor(endBucket.getUTCMinutes() / 5) * 5, 0, 0);
    } else if (settings.unit === "hour") {
      endBucket.setUTCMinutes(0, 0, 0);
    } else {
      endBucket.setUTCHours(0, 0, 0, 0);
    }
    const periodMs = (settings.count - 1) * settings.stepMs;
    const start = new Date(endBucket.getTime() - periodMs);
    const visitStart = new Date(now.getTime() - periodMs);

    const [activeBuckets, totalVisits] = await Promise.all([
      VisitorSession.aggregate([
        { $match: { lastSeenAt: { $gte: new Date(now.getTime() - 90 * 1000) } } },
        { $group: { _id: "$role", count: { $sum: 1 } } },
      ]),
      VisitorSession.countDocuments({ lastSeenAt: { $gte: visitStart, $lte: now } }),
    ]);

    const active = { guest: 0, user: 0, moderator: 0, admin: 0 };
    activeBuckets.forEach(({ _id, count }) => {
      if (ROLES.includes(_id)) active[_id] = count;
    });

    const sampledAt = new Date(
      Math.floor(now.getTime() / FIVE_MINUTES_MS) * FIVE_MINUTES_MS
    );
    const snapshot = { sampledAt, ...active };
    try {
      await VisitorSnapshot.updateOne({ sampledAt }, { $set: snapshot }, { upsert: true });
    } catch (error) {
      if (error.code !== 11000) throw error;
      await VisitorSnapshot.updateOne({ sampledAt }, { $set: snapshot });
    }

    const visitorBuckets = await VisitorSnapshot.aggregate([
      { $match: { sampledAt: { $gte: start, $lte: now } } },
      { $sort: { sampledAt: 1 } },
      {
        $group: {
          _id: {
            $dateToString: {
              format: settings.format,
              date: "$sampledAt",
              timezone: "UTC",
            },
          },
          guest: { $last: "$guest" },
          user: { $last: "$user" },
          moderator: { $last: "$moderator" },
          admin: { $last: "$admin" },
        },
      },
    ]);

    const series = Array.from({ length: settings.count }, (_, index) => {
      const timestamp = new Date(start.getTime() + index * settings.stepMs);
      return {
        timestamp: timestamp.toISOString(),
        guest: 0,
        user: 0,
        moderator: 0,
        admin: 0,
      };
    });
    const seriesByBucket = new Map(
      series.map((point) => [
        settings.unit === "5min"
          ? point.timestamp.slice(0, 16)
          : settings.unit === "hour"
            ? point.timestamp.slice(0, 13)
            : point.timestamp.slice(0, 10),
        point,
      ])
    );

    visitorBuckets.forEach(({ _id, ...counts }) => {
      const point = seriesByBucket.get(_id);
      if (point) {
        ROLES.forEach((role) => {
          point[role] = counts[role] || 0;
        });
      }
    });

    res.set("Cache-Control", "no-store");
    return res.status(200).json({
      success: true,
      range,
      active: {
        ...active,
        total: ROLES.reduce((total, role) => total + active[role], 0),
      },
      totalVisits,
      series,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { trackVisitor, getVisitorStats };
