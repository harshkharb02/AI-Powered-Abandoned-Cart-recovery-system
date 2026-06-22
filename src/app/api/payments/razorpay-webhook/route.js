import { NextResponse } from "next/server";
import crypto from "crypto";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import UserPlan from "@/models/UserPlan";
import Cart from "@/models/Cart";
import { PLAN_CONFIGS, SUBSCRIPTION_STATUS } from "@/constants/plans";
import { logApiError, logApiSuccess } from "@/lib/apiLogger";

export async function POST(request) {
  try {
    const rawBody = await request.text();
    const signature = request.headers.get("x-razorpay-signature");

    if (!signature) {
      console.error("Missing Razorpay webhook signature");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Verify webhook signature
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
    const generatedSignature = crypto
      .createHmac("sha256", secret)
      .update(rawBody)
      .digest("hex");

    if (generatedSignature !== signature) {
      console.error("Invalid Razorpay webhook signature");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const eventData = JSON.parse(rawBody);
    const event = eventData.event;

    console.log(`Processing Razorpay webhook event: ${event}`, eventData);

    await connectDB();

    // Handle different webhook events
    switch (event) {
      case "subscription.authenticated": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          // If dates are available, treat as active. Otherwise mark pending authenticated
          const hasDates =
            !!subscriptionEntity.current_start &&
            !!subscriptionEntity.current_end;

          if (hasDates) {
            if (userPlan.status !== SUBSCRIPTION_STATUS.ACTIVE) {
              userPlan.status = SUBSCRIPTION_STATUS.ACTIVE;
            }
            userPlan.startDate = new Date(
              subscriptionEntity.current_start * 1000
            );
            userPlan.endDate = new Date(subscriptionEntity.current_end * 1000);
            if (subscriptionEntity.next_charge_at) {
              userPlan.nextBillingDate = new Date(
                subscriptionEntity.next_charge_at * 1000
              );
            }
          } else {
            if (userPlan.status !== SUBSCRIPTION_STATUS.ACTIVE) {
              userPlan.status = SUBSCRIPTION_STATUS.PENDING;
            }
          }

          await userPlan.save();
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.authenticated",
          subscriptionId: subscriptionId,
        });
        break;
      }
      case "subscription.activated": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        // Update UserPlan and User with active status
        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          // Idempotency check: Only update if not already active
          if (userPlan.status !== SUBSCRIPTION_STATUS.ACTIVE) {
            userPlan.status = SUBSCRIPTION_STATUS.ACTIVE;
            userPlan.startDate = new Date(
              subscriptionEntity.current_start * 1000
            );
            userPlan.endDate = new Date(subscriptionEntity.current_end * 1000);
            if (
              subscriptionEntity.next_charge_at &&
              Number.isFinite(subscriptionEntity.next_charge_at)
            ) {
              userPlan.nextBillingDate = new Date(
                subscriptionEntity.next_charge_at * 1000
              );
            }
            await userPlan.save();
          } else {
            // Already active, just update dates if needed
            userPlan.startDate = new Date(
              subscriptionEntity.current_start * 1000
            );
            userPlan.endDate = new Date(subscriptionEntity.current_end * 1000);
            if (
              subscriptionEntity.next_charge_at &&
              Number.isFinite(subscriptionEntity.next_charge_at)
            ) {
              userPlan.nextBillingDate = new Date(
                subscriptionEntity.next_charge_at * 1000
              );
            }
            await userPlan.save();
          }

          // Cancel previous active plan for this user
          await UserPlan.updateMany(
            {
              userId: userPlan.userId,
              status: {
                $in: [SUBSCRIPTION_STATUS.ACTIVE, SUBSCRIPTION_STATUS.TRIALING],
              },
              _id: { $ne: userPlan._id },
            },
            {
              $set: {
                status: SUBSCRIPTION_STATUS.CANCELED,
                endDate: new Date(),
              },
            }
          );

          // Update user
          const user = await User.findById(userPlan.userId);
          if (user) {
            const planConfig = PLAN_CONFIGS[userPlan.plan];

            // Check if user subscription needs updating
            const needsUpdate =
              user.subscription.status !== SUBSCRIPTION_STATUS.ACTIVE ||
              user.subscription.userPlanId?.toString() !==
                userPlan._id.toString();

            if (needsUpdate) {
              await User.findByIdAndUpdate(user._id, {
                $set: {
                  "subscription.status": SUBSCRIPTION_STATUS.ACTIVE,
                  "subscription.plan": userPlan.plan,
                  "subscription.limits": planConfig,
                  "subscription.currentBillingPeriod": {
                    startDate: userPlan.startDate,
                    endDate: userPlan.endDate,
                    isTrial: false,
                    maxAbandonedCalls: planConfig.abandonedCalls,
                    maxAbandonedSms: planConfig.abandonedSms,
                  },
                  "subscription.currentPeriodUsage": {
                    abandonedCallsUsed: 0,
                    abandonedSmsUsed: 0,
                    lastUpdated: new Date(),
                  },
                  "subscription.nextBillingDate": userPlan.nextBillingDate,
                  "subscription.userPlanId": userPlan._id,
                  "subscription.monthlyPrice": planConfig.monthlyPrice,
                  "subscription.lastPaymentDate": new Date(),
                },
              });
            }

            // Reactivate any limit-reached carts
            const limitReachedCarts = await Cart.find({
              userId: user._id,
              status: {
                $in: [
                  "subscription_inactive",
                  "billing_period_expired",
                  "abandoned_call_limit_reached",
                ],
              },
            });

            for (const cart of limitReachedCarts) {
              await Cart.findByIdAndUpdate(cart._id, {
                status: "inCheckout",
                statusReason: null,
                lastActivityAt: new Date(),
              });
            }

            console.log(
              `✅ Subscription activated for user: ${user._id}, reactivated ${limitReachedCarts.length} carts`
            );
          }
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.activated",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "subscription.charged": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        // Update billing information
        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          // Update next billing date
          if (
            subscriptionEntity.next_charge_at &&
            Number.isFinite(subscriptionEntity.next_charge_at)
          ) {
            userPlan.nextBillingDate = new Date(
              subscriptionEntity.next_charge_at * 1000
            );
          }
          userPlan.lastPaymentDate = new Date();
          await userPlan.save();

          // Update user
          await User.findByIdAndUpdate(userPlan.userId, {
            $set: {
              "subscription.nextBillingDate": userPlan.nextBillingDate,
              "subscription.lastPaymentDate": userPlan.lastPaymentDate,
            },
          });

          console.log(`✅ Subscription charged for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.charged",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "subscription.cancelled": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        // Update UserPlan with cancelled status
        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          userPlan.status = SUBSCRIPTION_STATUS.CANCELED;
          userPlan.endDate = new Date();
          await userPlan.save();

          // Only update user if this was the active subscription
          const user = await User.findById(userPlan.userId);
          if (
            user &&
            user.subscription.userPlanId?.toString() === userPlan._id.toString()
          ) {
            await User.findByIdAndUpdate(userPlan.userId, {
              $set: {
                "subscription.status": SUBSCRIPTION_STATUS.CANCELED,
              },
            });

            console.log(
              `✅ Subscription cancelled for user: ${userPlan.userId}`
            );
          } else {
            console.log(
              `⚠️ Subscription cancelled but not active: ${subscriptionId}`
            );
          }
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.cancelled",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "payment.captured": {
        const paymentEntity = eventData.payload.payment.entity;
        const subscriptionId = paymentEntity.subscription_id;

        if (subscriptionId) {
          const userPlan = await UserPlan.findOne({
            "razorpay.subscriptionId": subscriptionId,
          });

          if (userPlan) {
            // Record last payment id
            userPlan.razorpay = userPlan.razorpay || {};
            userPlan.razorpay.lastPaymentId = paymentEntity.id;
            userPlan.lastPaymentDate = new Date();

            // If not already active, move to active on successful capture
            if (userPlan.status !== SUBSCRIPTION_STATUS.ACTIVE) {
              userPlan.status = SUBSCRIPTION_STATUS.ACTIVE;
            }
            await userPlan.save();
          }
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "payment.captured",
          subscriptionId: subscriptionId || null,
          paymentId: paymentEntity.id,
        });
        break;
      }

      case "subscription.halted": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        // Update UserPlan and User with paused status
        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          userPlan.status = SUBSCRIPTION_STATUS.PAUSED;
          await userPlan.save();

          // Update user
          await User.findByIdAndUpdate(userPlan.userId, {
            $set: {
              "subscription.status": SUBSCRIPTION_STATUS.PAUSED,
            },
          });

          console.log(`✅ Subscription paused for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.halted",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "invoice.payment_failed": {
        const invoiceEntity = eventData.payload.invoice.entity;
        const subscriptionId = invoiceEntity.subscription_id;

        // Update UserPlan and User with past_due status
        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          userPlan.status = SUBSCRIPTION_STATUS.PAST_DUE;
          await userPlan.save();

          // Update user
          await User.findByIdAndUpdate(userPlan.userId, {
            $set: {
              "subscription.status": SUBSCRIPTION_STATUS.PAST_DUE,
            },
          });

          console.log(
            `⚠️ Payment failed for user: ${userPlan.userId}, subscription: ${subscriptionId}`
          );
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "invoice.payment_failed",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "payment.failed": {
        const paymentEntity = eventData.payload.payment.entity;
        const subscriptionId = paymentEntity.subscription_id;
        const customerId = paymentEntity.customer_id;

        // Prefer subscriptionId; if missing, fall back to customerId + latest pending/active plan
        let userPlan = null;
        if (subscriptionId) {
          userPlan = await UserPlan.findOne({
            "razorpay.subscriptionId": subscriptionId,
          });
        } else if (customerId) {
          userPlan = await UserPlan.findOne({
            "razorpay.customerId": customerId,
            status: {
              $in: [SUBSCRIPTION_STATUS.PENDING, SUBSCRIPTION_STATUS.ACTIVE],
            },
          }).sort({ createdAt: -1 });
        }

        if (userPlan) {
          // Distinguish first-payment failure (cancelled) vs recurring charge failure (past_due)
          const isFirstPayment =
            userPlan.status === SUBSCRIPTION_STATUS.PENDING;
          userPlan.status = isFirstPayment
            ? SUBSCRIPTION_STATUS.CANCELED
            : SUBSCRIPTION_STATUS.PAST_DUE;
          if (isFirstPayment) {
            userPlan.endDate = new Date();
          }
          await userPlan.save();

          // Reflect on user document
          await User.findByIdAndUpdate(userPlan.userId, {
            $set: {
              "subscription.status": userPlan.status,
            },
          });

          console.log(
            `⚠️ Payment failed (first: ${isFirstPayment}), set status: ${
              userPlan.status
            }, subscription: ${subscriptionId || "n/a"}, customer: ${
              customerId || "n/a"
            }`
          );
        } else {
          console.log(
            `⚠️ payment.failed received but no matching plan found (sub: ${
              subscriptionId || "n/a"
            }, customer: ${customerId || "n/a"})`
          );
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "payment.failed",
          paymentId: paymentEntity.id,
        });
        break;
      }

      case "subscription.paused": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          userPlan.status = SUBSCRIPTION_STATUS.PAUSED;
          await userPlan.save();

          await User.findByIdAndUpdate(userPlan.userId, {
            $set: { "subscription.status": SUBSCRIPTION_STATUS.PAUSED },
          });

          console.log(`✅ Subscription paused for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.paused",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "subscription.resumed": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          userPlan.status = SUBSCRIPTION_STATUS.ACTIVE;
          await userPlan.save();

          await User.findByIdAndUpdate(userPlan.userId, {
            $set: { "subscription.status": SUBSCRIPTION_STATUS.ACTIVE },
          });

          console.log(`✅ Subscription resumed for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.resumed",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "subscription.pending": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan && userPlan.status !== SUBSCRIPTION_STATUS.ACTIVE) {
          userPlan.status = SUBSCRIPTION_STATUS.PENDING;
          await userPlan.save();
          console.log(`⏳ Subscription pending for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.pending",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "subscription.completed": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          userPlan.status = SUBSCRIPTION_STATUS.EXPIRED;
          userPlan.endDate = new Date();
          await userPlan.save();

          await User.findByIdAndUpdate(userPlan.userId, {
            $set: { "subscription.status": SUBSCRIPTION_STATUS.EXPIRED },
          });

          console.log(`✅ Subscription completed for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.completed",
          subscriptionId: subscriptionId,
        });
        break;
      }

      case "subscription.updated": {
        const subscriptionEntity = eventData.payload.subscription.entity;
        const subscriptionId = subscriptionEntity.id;

        const userPlan = await UserPlan.findOne({
          "razorpay.subscriptionId": subscriptionId,
        });

        if (userPlan) {
          if (subscriptionEntity.current_start) {
            userPlan.startDate = new Date(
              subscriptionEntity.current_start * 1000
            );
          }
          if (subscriptionEntity.current_end) {
            userPlan.endDate = new Date(subscriptionEntity.current_end * 1000);
          }
          if (
            subscriptionEntity.next_charge_at &&
            Number.isFinite(subscriptionEntity.next_charge_at)
          ) {
            userPlan.nextBillingDate = new Date(
              subscriptionEntity.next_charge_at * 1000
            );
          }
          await userPlan.save();
          console.log(`📝 Subscription updated for user: ${userPlan.userId}`);
        }

        logApiSuccess("POST", "/api/payments/razorpay-webhook", 200, null, {
          event: "subscription.updated",
          subscriptionId: subscriptionId,
        });
        break;
      }

      default: {
        console.log(`Unhandled webhook event: ${event}`);
      }
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Error processing Razorpay webhook:", error);

    logApiError("POST", "/api/payments/razorpay-webhook", 500, error, null, {});

    return NextResponse.json(
      { error: "Webhook processing failed" },
      { status: 500 }
    );
  }
}
