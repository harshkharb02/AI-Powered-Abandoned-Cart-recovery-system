import mongoose from "mongoose";

const userAlertSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: [
        "subscription_expired",
        "subscription_canceled", 
        "subscription_paused",
        "abandoned_call_limit_reached",
        "sms_limit_reached",
        "agent_limit_reached",
        "payment_failed",
        "service_disruption",
        "billing_period_expired",
        "subscription_inactive"
      ],
      required: true,
    },
    title: {
      type: String,
      required: true,
    },
    message: {
      type: String,
      required: true,
    },
    isResolved: {
      type: Boolean,
      default: false,
      index: true,
    },
    isDismissed: {
      type: Boolean,
      default: false,
      index: true,
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      default: "medium",
      index: true,
    },
    actionRequired: {
      type: Boolean,
      default: false,
    },
    actionUrl: {
      type: String,
    },
    metadata: {
      type: Object,
      default: {},
    },
    resolvedAt: {
      type: Date,
    },
    dismissedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

// Compound indexes for efficient queries
userAlertSchema.index({ userId: 1, isResolved: 1, isDismissed: 1 });
userAlertSchema.index({ userId: 1, priority: 1, createdAt: -1 });

const UserAlert = mongoose.models.UserAlert || mongoose.model("UserAlert", userAlertSchema);

export default UserAlert;
