const mongoose = require("mongoose");

const visitorSnapshotSchema = new mongoose.Schema(
  {
    sampledAt: {
      type: Date,
      required: true,
    },
    guest: { type: Number, default: 0, required: true },
    user: { type: Number, default: 0, required: true },
    moderator: { type: Number, default: 0, required: true },
    admin: { type: Number, default: 0, required: true },
  },
  { timestamps: false }
);

visitorSnapshotSchema.index(
  { sampledAt: 1 },
  { unique: true, expireAfterSeconds: 60 * 60 * 24 * 400 }
);

module.exports = mongoose.model("VisitorSnapshot", visitorSnapshotSchema);
