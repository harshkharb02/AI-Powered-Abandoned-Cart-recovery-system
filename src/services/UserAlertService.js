import UserAlert from "../models/UserAlert.js";
import { logDbOperation } from "../lib/apiLogger.js";

/**
 * User Alert Service
 * Handles creation, management, and resolution of user alerts
 */
class UserAlertService {
  /**
   * Create a new user alert
   */
  async createAlert(userId, type, title, message, options = {}) {
    try {
      // Check if similar alert already exists and is active
      const existingAlert = await UserAlert.findOne({
        userId,
        type,
        isResolved: false,
        isDismissed: false,
      });

      if (existingAlert) {
        console.log(`Alert of type ${type} already exists for user ${userId}`);
        return existingAlert;
      }

      const alert = new UserAlert({
        userId,
        type,
        title,
        message,
        priority: options.priority || "medium",
        actionRequired: options.actionRequired || false,
        actionUrl: options.actionUrl,
        metadata: options.metadata || {},
      });

      await alert.save();

      logDbOperation("create", "UserAlert", null, {
        alertId: alert._id,
        userId,
        type,
        priority: alert.priority,
        actionRequired: alert.actionRequired,
      });

      console.log(`✅ Created alert: ${type} for user ${userId}`);
      return alert;
    } catch (error) {
      console.error("Error creating user alert:", error);
      throw error;
    }
  }

  /**
   * Get active alerts for a user
   */
  async getActiveAlerts(userId, limit = 10) {
    try {
      const alerts = await UserAlert.find({
        userId,
        isResolved: false,
        isDismissed: false,
      })
        .sort({ priority: -1, createdAt: -1 }) // Critical first, then by date
        .limit(limit);

      return alerts;
    } catch (error) {
      console.error("Error fetching user alerts:", error);
      throw error;
    }
  }

  /**
   * Get all alerts for a user (including resolved/dismissed)
   */
  async getAllAlerts(userId, page = 1, limit = 20) {
    try {
      const skip = (page - 1) * limit;
      
      const alerts = await UserAlert.find({ userId })
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit);

      const total = await UserAlert.countDocuments({ userId });

      return {
        alerts,
        pagination: {
          page,
          limit,
          total,
          pages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error("Error fetching all user alerts:", error);
      throw error;
    }
  }

  /**
   * Mark alert as resolved
   */
  async resolveAlert(alertId, userId) {
    try {
      const alert = await UserAlert.findOneAndUpdate(
        { _id: alertId, userId },
        {
          isResolved: true,
          resolvedAt: new Date(),
        },
        { new: true }
      );

      if (!alert) {
        throw new Error("Alert not found or access denied");
      }

      logDbOperation("update", "UserAlert", null, {
        alertId,
        userId,
        action: "alert_resolved",
      });

      console.log(`✅ Resolved alert ${alertId} for user ${userId}`);
      return alert;
    } catch (error) {
      console.error("Error resolving alert:", error);
      throw error;
    }
  }

  /**
   * Mark alert as dismissed
   */
  async dismissAlert(alertId, userId) {
    try {
      const alert = await UserAlert.findOneAndUpdate(
        { _id: alertId, userId },
        {
          isDismissed: true,
          dismissedAt: new Date(),
        },
        { new: true }
      );

      if (!alert) {
        throw new Error("Alert not found or access denied");
      }

      logDbOperation("update", "UserAlert", null, {
        alertId,
        userId,
        action: "alert_dismissed",
      });

      console.log(`✅ Dismissed alert ${alertId} for user ${userId}`);
      return alert;
    } catch (error) {
      console.error("Error dismissing alert:", error);
      throw error;
    }
  }

  /**
   * Check and auto-resolve alerts based on current user state
   */
  async checkAndResolveAlerts(userId, userData) {
    try {
      const activeAlerts = await this.getActiveAlerts(userId);
      const resolvedAlerts = [];

      for (const alert of activeAlerts) {
        let shouldResolve = false;

        switch (alert.type) {
          case "abandoned_call_limit_reached":
            // Check if user has upgraded plan or limit increased
            if (userData?.subscription?.currentBillingPeriod?.maxAbandonedCalls > alert.metadata?.maxAbandonedCalls) {
              shouldResolve = true;
            }
            break;

          case "subscription_expired":
          case "subscription_canceled":
          case "subscription_paused":
          case "billing_period_expired":
          case "subscription_inactive":
            // Check if subscription is now active
            if (userData?.subscription?.status === "active" || userData?.subscription?.status === "trialing") {
              shouldResolve = true;
            }
            break;

          case "payment_failed":
            // Check if payment is now successful
            if (userData?.subscription?.status === "active") {
              shouldResolve = true;
            }
            break;
        }

        if (shouldResolve) {
          await this.resolveAlert(alert._id, userId);
          resolvedAlerts.push(alert);
        }
      }

      if (resolvedAlerts.length > 0) {
        console.log(`✅ Auto-resolved ${resolvedAlerts.length} alerts for user ${userId}`);
      }

      return resolvedAlerts;
    } catch (error) {
      console.error("Error checking and resolving alerts:", error);
      throw error;
    }
  }

  /**
   * Get alert statistics for a user
   */
  async getAlertStats(userId) {
    try {
      const stats = await UserAlert.aggregate([
        { $match: { userId: userId } },
        {
          $group: {
            _id: null,
            total: { $sum: 1 },
            active: {
              $sum: {
                $cond: [
                  { $and: [{ $eq: ["$isResolved", false] }, { $eq: ["$isDismissed", false] }] },
                  1,
                  0,
                ],
              },
            },
            resolved: { $sum: { $cond: [{ $eq: ["$isResolved", true] }, 1, 0] } },
            dismissed: { $sum: { $cond: [{ $eq: ["$isDismissed", true] }, 1, 0] } },
            critical: {
              $sum: { $cond: [{ $eq: ["$priority", "critical"] }, 1, 0] },
            },
            high: {
              $sum: { $cond: [{ $eq: ["$priority", "high"] }, 1, 0] },
            },
          },
        },
      ]);

      return stats[0] || {
        total: 0,
        active: 0,
        resolved: 0,
        dismissed: 0,
        critical: 0,
        high: 0,
      };
    } catch (error) {
      console.error("Error getting alert stats:", error);
      throw error;
    }
  }

  /**
   * Clean up old resolved alerts (older than 30 days)
   */
  async cleanupOldAlerts() {
    try {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

      const result = await UserAlert.deleteMany({
        isResolved: true,
        resolvedAt: { $lt: thirtyDaysAgo },
      });

      console.log(`🧹 Cleaned up ${result.deletedCount} old resolved alerts`);
      return result.deletedCount;
    } catch (error) {
      console.error("Error cleaning up old alerts:", error);
      throw error;
    }
  }
}

// Export singleton instance
const userAlertService = new UserAlertService();
export default userAlertService;
export { UserAlertService };
