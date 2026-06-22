"use client";

import { useState, useEffect } from "react";
import {
  FiAlertTriangle,
  FiX,
  FiCheck,
  FiExternalLink,
  FiClock,
} from "react-icons/fi";
import toast from "react-hot-toast";

const DashboardAlerts = () => {
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);

  useEffect(() => {
    fetchAlerts();
  }, []);

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const response = await fetch("/api/user-alerts?active=true&limit=5");
      const data = await response.json();

      if (data.success) {
        setAlerts(data.alerts);
        setStats(data.stats);
      } else {
        console.error("Failed to fetch alerts:", data.error);
      }
    } catch (error) {
      console.error("Error fetching alerts:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (alertId) => {
    try {
      const response = await fetch("/api/user-alerts/resolve", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ alertId }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Alert resolved successfully");
        setAlerts(alerts.filter((alert) => alert._id !== alertId));
        if (stats) {
          setStats({
            ...stats,
            active: stats.active - 1,
            resolved: stats.resolved + 1,
          });
        }
      } else {
        toast.error(data.error || "Failed to resolve alert");
      }
    } catch (error) {
      console.error("Error resolving alert:", error);
      toast.error("Failed to resolve alert");
    }
  };

  const handleDismiss = async (alertId) => {
    try {
      const response = await fetch("/api/user-alerts/dismiss", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ alertId }),
      });

      const data = await response.json();

      if (data.success) {
        toast.success("Alert dismissed");
        setAlerts(alerts.filter((alert) => alert._id !== alertId));
        if (stats) {
          setStats({
            ...stats,
            active: stats.active - 1,
            dismissed: stats.dismissed + 1,
          });
        }
      } else {
        toast.error(data.error || "Failed to dismiss alert");
      }
    } catch (error) {
      console.error("Error dismissing alert:", error);
      toast.error("Failed to dismiss alert");
    }
  };

  const getAlertStyles = (priority) => {
    switch (priority) {
      case "critical":
        return "bg-red-50 border-red-200 text-red-800";
      case "high":
        return "bg-orange-50 border-orange-200 text-orange-800";
      case "medium":
        return "bg-yellow-50 border-yellow-200 text-yellow-800";
      case "low":
        return "bg-blue-50 border-blue-200 text-blue-800";
      default:
        return "bg-gray-50 border-gray-200 text-gray-800";
    }
  };

  const getAlertIcon = (priority) => {
    switch (priority) {
      case "critical":
      case "high":
        return <FiAlertTriangle className="w-5 h-5" />;
      default:
        return <FiClock className="w-5 h-5" />;
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  // Don't show skeleton - load in background
  if (loading) {
    return null;
  }

  if (!alerts || alerts.length === 0) {
    return null;
  }

  return (
    <div className="mb-6 space-y-3">
      {alerts.map((alert) => (
        <div
          key={alert._id}
          className={`rounded-lg border p-4 ${getAlertStyles(alert.priority)}`}
        >
          <div className="flex items-start justify-between">
            <div className="flex items-start space-x-3 flex-1">
              <div className="flex-shrink-0 mt-0.5">
                {getAlertIcon(alert.priority)}
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold mb-1">{alert.title}</h3>
                <p className="text-sm opacity-90 mb-2">{alert.message}</p>
                <div className="flex items-center space-x-4 text-xs opacity-75">
                  <span>Priority: {alert.priority}</span>
                  <span>Created: {formatDate(alert.createdAt)}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center space-x-2 ml-4">
              {alert.actionRequired && alert.actionUrl && (
                <a
                  href={alert.actionUrl}
                  className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-white bg-opacity-50 hover:bg-opacity-75 transition-colors"
                >
                  <FiExternalLink className="w-3 h-3 mr-1" />
                  Take Action
                </a>
              )}
              <button
                onClick={() => handleResolve(alert._id)}
                className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-green-100 text-green-700 hover:bg-green-200 transition-colors"
                title="Mark as resolved"
              >
                <FiCheck className="w-3 h-3 mr-1" />
                Resolve
              </button>
              <button
                onClick={() => handleDismiss(alert._id)}
                className="inline-flex items-center px-3 py-1.5 text-xs font-medium rounded-md bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
                title="Dismiss alert"
              >
                <FiX className="w-3 h-3 mr-1" />
                Dismiss
              </button>
            </div>
          </div>
        </div>
      ))}

      {stats && stats.active > 5 && (
        <div className="text-center">
          <button className="text-sm text-gray-500 hover:text-gray-700 underline">
            View all {stats.active} alerts
          </button>
        </div>
      )}
    </div>
  );
};

export default DashboardAlerts;
