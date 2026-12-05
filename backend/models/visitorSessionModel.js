const mongoose = require("mongoose");

const visitorSessionSchema = new mongoose.Schema(
  {
    visitorId: {
      type: String,
      required: true,
      unique: true,
      match: /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i,
    },
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    mergedIntoUserId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    identityVersion: {
      type: Number,
      default: 2,
      required: true,
    },
    role: {
      type: String,
      enum: ["guest", "user", "moderator", "admin"],
      default: "guest",
      required: true,
    },
    firstSeenAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    lastSeenAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { timestamps: false }
);

visitorSessionSchema.index({ userId: 1 }, { unique: true, sparse: true });
visitorSessionSchema.index({ mergedIntoUserId: 1 });
visitorSessionSchema.index(
  { firstSeenAt: 1 },
  { expireAfterSeconds: 60 * 60 * 24 * 400 }
);
visitorSessionSchema.index({ lastSeenAt: 1 });

module.exports = mongoose.model("VisitorSession", visitorSessionSchema);
