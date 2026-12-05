const express = require("express");
const rateLimit = require("express-rate-limit");
const { protect, authorize, optionalAuth } = require("../middlewares/authMiddleware");
const { getVisitorStats, trackVisitor } = require("../controllers/analyticsController");

const router = express.Router();
const visitorTrackingLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    success: false,
    message: "Visitor tracking limit reached. Please try again shortly.",
  },
});

router.post("/visitors", visitorTrackingLimiter, optionalAuth, trackVisitor);
router.get("/visitors", protect, authorize("admin"), getVisitorStats);

module.exports = router;
