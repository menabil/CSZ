const { randomUUID } = require("node:crypto");
const VisitorSession = require("../models/visitorSessionModel");

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const FIVE_MINUTES_MS = 5 * 60 * 1000;
const ROLES = ["guest", "user", "moderator", "admin"];
const RANGES = {
  "1h": { count: 13, stepMs: FIVE_MINUTES_MS, unit: "5min" },
  "6h": { count: 7, stepMs: HOUR_MS, unit: "hour" },
  "12h": { count: 13, stepMs: HOUR_MS, unit: "hour" },
  "24h": { count: 25, stepMs: HOUR_MS, unit: "hour" },
  "7d": { count: 8, stepMs: DAY_MS, unit: "day" },
  "14d": { count: 15, stepMs: DAY_MS, unit: "day" },
  "30d": { count: 31, stepMs: DAY_MS, unit: "day" },
  "90d": { count: 91, stepMs: DAY_MS, unit: "day" },
  "6m": { count: 184, stepMs: DAY_MS, unit: "day" },
  "1y": { count: 366, stepMs: DAY_MS, unit: "day" },
};

const trackGuestVisitor = async (visitorId, now) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const visitor = await VisitorSession.findOne({ visitorId });
    if (visitor) {
      await VisitorSession.updateOne(
        { _id: visitor._id },
        { $set: { lastSeenAt: now, identityVersion: 2 } }
      );
      if (visitor.mergedIntoUserId) {
        await VisitorSession.updateOne(
          { userId: visitor.mergedIntoUserId },
          { $set: { lastSeenAt: now } }
        );
      }
      return;
    }

    try {
      await VisitorSession.create({
        visitorId,
        role: "guest",
        identityVersion: 2,
        firstSeenAt: now,
        lastSeenAt: now,
      });
      return;
    } catch (error) {
      if (error.code !== 11000 || attempt === 2) throw error;
    }
  }
  throw new Error("Could not reconcile the guest visitor identity.");
};

const trackAuthenticatedVisitor = async (visitorId, userId, role, now) => {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const [accountVisitor, browserVisitor] = await Promise.all([
      VisitorSession.findOne({ userId }),
      VisitorSession.findOne({ visitorId }),
    ]);

    try {
      if (accountVisitor) {
        const sameVisitor = browserVisitor && String(browserVisitor._id) === String(accountVisitor._id);
        const mergeableGuest =
          browserVisitor &&
          !browserVisitor.userId &&
          !browserVisitor.mergedIntoUserId &&
          !sameVisitor;

        const accountUpdate = { role, lastSeenAt: now, identityVersion: 2 };
        if (mergeableGuest) {
          accountUpdate.firstSeenAt = new Date(
            Math.min(
              new Date(accountVisitor.firstSeenAt).getTime(),
              new Date(browserVisitor.firstSeenAt).getTime()
            )
          );
        }
        await VisitorSession.updateOne(
          { _id: accountVisitor._id },
          { $set: accountUpdate }
        );

        if (mergeableGuest) {
          await VisitorSession.updateOne(
            { _id: browserVisitor._id },
            { $set: { mergedIntoUserId: userId, role, lastSeenAt: now, identityVersion: 2 } }
          );
        } else if (!browserVisitor) {
          await VisitorSession.create({
            visitorId,
            role,
            mergedIntoUserId: userId,
            identityVersion: 2,
            firstSeenAt: now,
            lastSeenAt: now,
          });
        } else if (
          browserVisitor.mergedIntoUserId &&
          String(browserVisitor.mergedIntoUserId) === String(userId)
        ) {
          await VisitorSession.updateOne(
            { _id: browserVisitor._id },
            { $set: { lastSeenAt: now, identityVersion: 2 } }
          );
        }
        return;
      }

      if (browserVisitor && !browserVisitor.userId && !browserVisitor.mergedIntoUserId) {
        await VisitorSession.updateOne(
          { _id: browserVisitor._id },
          { $set: { userId, role, lastSeenAt: now, identityVersion: 2 } }
        );
        return;
      }

      if (browserVisitor?.userId && String(browserVisitor.userId) === String(userId)) {
        continue;
      }

      await VisitorSession.create({
        visitorId: browserVisitor ? randomUUID() : visitorId,
        userId,
        role,
        identityVersion: 2,
        firstSeenAt: now,
        lastSeenAt: now,
      });
      return;
    } catch (error) {
      if (error.code !== 11000 || attempt === 2) throw error;
    }
  }
  throw new Error("Could not reconcile the visitor with the signed-in account.");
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
    if (req.user?.isActive && ROLES.includes(req.user.role)) {
      await trackAuthenticatedVisitor(visitorId, req.user._id, req.user.role, now);
    } else {
      await trackGuestVisitor(visitorId, now);
    }

    return res.status(200).json({ success: true });
  } catch (error) {
    next(error);
  }
};

const getZonedParts = (date, timeZone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const values = Object.fromEntries(
    parts
      .filter(({ type }) => ["year", "month", "day", "hour", "minute"].includes(type))
      .map(({ type, value }) => [type, Number(value)])
  );
  return values;
};

const toUtcDate = (parts, timeZone) => {
  const targetTime = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour || 0,
    parts.minute || 0
  );
  let timestamp = targetTime;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    const actual = getZonedParts(new Date(timestamp), timeZone);
    const actualTime = Date.UTC(
      actual.year,
      actual.month - 1,
      actual.day,
      actual.hour,
      actual.minute
    );
    const correction = targetTime - actualTime;
    timestamp += correction;
    if (correction === 0) break;
  }

  return new Date(timestamp);
};

const getBucketStart = (now, settings, timeZone) => {
  const parts = getZonedParts(now, timeZone);
  if (settings.unit === "5min") {
    parts.minute = Math.floor(parts.minute / 5) * 5;
  } else {
    parts.minute = 0;
  }
  if (settings.unit === "day") parts.hour = 0;
  return toUtcDate(parts, timeZone);
};

const buildBucketTimestamps = (endBucket, settings, timeZone) => {
  if (settings.unit !== "day") {
    return Array.from({ length: settings.count }, (_, index) =>
      new Date(endBucket.getTime() - (settings.count - index - 1) * settings.stepMs)
    );
  }

  const endParts = getZonedParts(endBucket, timeZone);
  return Array.from({ length: settings.count }, (_, index) => {
    const daysBack = settings.count - index - 1;
    const localDate = new Date(
      Date.UTC(endParts.year, endParts.month - 1, endParts.day - daysBack)
    );
    return toUtcDate(
      {
        year: localDate.getUTCFullYear(),
        month: localDate.getUTCMonth() + 1,
        day: localDate.getUTCDate(),
        hour: 0,
        minute: 0,
      },
      timeZone
    );
  });
};

const getVisitorStats = async (req, res, next) => {
  try {
    const range = RANGES[req.query.range] ? req.query.range : "24h";
    const settings = RANGES[range];
    const now = new Date();
    const timeZone = req.query.timeZone || "UTC";
    try {
      new Intl.DateTimeFormat("en-US", { timeZone }).format(now);
    } catch {
      return res.status(400).json({
        success: false,
        message: "A valid time zone is required",
      });
    }

    const endBucket = getBucketStart(now, settings, timeZone);
    const periodMs = (settings.count - 1) * settings.stepMs;
    const visitStart = new Date(now.getTime() - periodMs);
    const timestamps = buildBucketTimestamps(endBucket, settings, timeZone);

    const [visitorBuckets, totalVisits] = await Promise.all([
      VisitorSession.aggregate([
        {
          $match: {
            identityVersion: 2,
            mergedIntoUserId: { $exists: false },
            firstSeenAt: { $gte: visitStart, $lte: now },
          },
        },
        {
          $group: {
            _id: {
              bucket: {
                $dateTrunc: {
                  date: "$firstSeenAt",
                  unit: settings.unit === "5min" ? "minute" : settings.unit,
                  ...(settings.unit === "5min" ? { binSize: 5 } : {}),
                  timezone: timeZone,
                },
              },
              role: "$role",
            },
            count: { $sum: 1 },
          },
        },
      ]),
      VisitorSession.countDocuments({
        identityVersion: 2,
        mergedIntoUserId: { $exists: false },
        firstSeenAt: { $gte: visitStart, $lte: now },
      }),
    ]);

    const series = timestamps.map((timestamp) => ({
      timestamp: timestamp.toISOString(),
      guest: 0,
      user: 0,
    }));
    const seriesByBucket = new Map(
      timestamps.map((timestamp, index) => [timestamp.getTime(), series[index]])
    );

    visitorBuckets.forEach(({ _id, count }) => {
      const point = seriesByBucket.get(new Date(_id.bucket).getTime());
      if (point && ROLES.includes(_id.role)) {
        const chartRole = _id.role === "guest" ? "guest" : "user";
        point[chartRole] += count;
      }
    });

    res.set("Cache-Control", "no-store");
    return res.status(200).json({
      success: true,
      range,
      timeZone,
      totalVisits,
      series,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { trackVisitor, getVisitorStats };
