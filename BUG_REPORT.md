# Deployment Bug Report

Last updated: 2025-11-12  
Environment: Production deployment of Skiddly (observed via live site)

## Summary

The following issues were discovered while exploring critical user journeys such as authentication, onboarding, payments, dashboard management, and agent configuration. Each item captures the observed behaviour, the expected outcome, and suggested next steps for remediation or further investigation.

---

## 1. Google Sign-in/Sign-up Flow Locks After Cancellation

- **Steps to Reproduce**
  1. Click the “Sign in with Google” or “Sign up with Google” button.
  2. When the Google auth window appears, close it or navigate back in the browser.
  3. Attempt to click the Google sign-in/up button again.
- **Observed**: The button becomes unresponsive—the state never resets, preventing another attempt.
- **Expected**: The auth state should reset on cancel/back, allowing repeated attempts.
- **Suggested Fix**: Ensure the OAuth popup/callback handlers clean up any pending state. Trigger a retry by resetting UI state on cancellation events (`onCancel`, `onRejected`, `onAbort` from the SDK).

---

## 2. Onboarding Page Typography Needs Update

- **Context**: Onboarding flow immediately after the payment completion.
- **Observed**: Fonts on the onboarding screen do not match the design specification.
- **Expected**: Typography should align with the latest brand guidelines.
- **Suggested Fix**: Confirm Tailwind/custom theme tokens for the onboarding layout and update typography classes (e.g., heading and paragraph utilities).

---

## 3. Password Reset Flow Fails

- **Steps to Reproduce**
  1. Navigate to “Forgot password”.
  2. Submit a registered email.
  3. Follow the reset link/process if available.
- **Observed**: The reset flow does not complete (error surfaced or email not sent). Exact error requires logging review.
- **Expected**: User should receive reset instructions and successfully change their password.
- **Suggested Fix**: Inspect server logs and API responses for `/api/auth/reset-password`. Verify email service credentials and token validation logic.

---

## 4. Payment Page Not Responsive on Mobile

- **Observed**: Critical elements overflow or require horizontal scrolling on mobile viewports; CTA placement breaks.
- **Expected**: Layout should adapt to common mobile widths (<768px) without clipping content.
- **Suggested Fix**: Review Tailwind/Turbo components for responsive classes. Add flex-wrap/grid adjustments and test using DevTools device emulation.

---

## 5. Dashboard → Twilio → “How to Connect” Page Missing

- **Steps to Reproduce**
  1. Open the dashboard.
  2. Navigate to the Twilio section.
  3. Click “How to connect”.
- **Observed**: Link/button does nothing or leads to a missing route.
- **Expected**: Users should see instructions for connecting their Twilio account.
- **Suggested Fix**: Wire the CTA to the correct route/modal. Verify that the target page exists and is accessible for the current plan/user role.

---

## 6. Dashboard Suggestions Panel Not Working

- **Observed**: “Any suggestions” section on the dashboard does not load content or interactions fail.
- **Expected**: Suggestions should load and allow interaction (e.g., dismiss, open details).
- **Suggested Fix**: Check API powering suggestions and ensure component state hooks handle loading/error states correctly.

---

## 7. Post-Logout Back Navigation Still Accessible

- **Steps to Reproduce**
  1. Log out of the application.
  2. Click the browser back button.
- **Observed**: Returning to protected pages is still possible (cached content shown or session persists).
- **Expected**: Back navigation should redirect to login or show a logged-out state.
- **Suggested Fix**: Add cache-control headers to protected responses and guard client routes with session checks. Consider using `router.replace` and history manipulation on logout.

---

## 8. Dashboard Buttons Not Responsive

- **Observed**: Certain CTA buttons on the dashboard (exact modules unspecified) do not resize or reposition properly on smaller screens.
- **Expected**: Buttons should remain usable and visible across breakpoints.
- **Suggested Fix**: Audit button components for responsive classes (`w-full`, `sm:`, `md:` modifiers). Validate layout inside flex/grid containers.

---

## 9. Missing Contact Page

- **Observed**: There is no accessible Contact page/link in the navigation.
- **Expected**: Users should be able to access a support/contact page.
- **Suggested Fix**: Add a contact route or ensure existing page is linked in the header/footer. Confirm content is deployed.

---

## 10. Agent Creation → Commerce Stage Tooltip/Copy Missing

- **Steps to Reproduce**
  1. Create a new agent through the Agent Wizard.
  2. Proceed to the “Commerce” stage.
- **Observed**: A “?” help icon or tooltip does not display the intended guidance.
- **Expected**: Tooltip/explanatory text should appear to guide the user.
- **Suggested Fix**: Check conditional rendering for the helper component. Ensure copy and icons load (asset path, translation key, etc.).

---

## 11. Home Page Missing Custom Date Filter After Agent Creation

- **Observed**: Once an agent is created, the home dashboard lacks the “Custom Date” filter option for analytics/metrics.
- **Expected**: Date filter should remain available irrespective of agent creation.
- **Suggested Fix**: Review state management for filters. Ensure the filter list is not being replaced or gated by agent state.

---

## 12. “Make Agent Live” Action Fails

- **Steps to Reproduce**
  1. Go to the Agent management page.
  2. Click “Make Agent Live”.
- **Observed**: An error message appears; the agent does not transition to live status.
- **Expected**: Agent should move to live state if prerequisites are satisfied.
- **Suggested Fix**: Inspect API call response and validation logic. Confirm required configuration (Twilio, Shopify, payment plan) is enforced with clear error messaging.

---

## Next Steps

- Prioritise fixes based on user impact (authentication, payments, and dashboard CTA issues are high priority).
- Capture console/network traces for reproducible errors (sign-in state, password reset, agent activation).
- Add automated tests for authentication flows, responsive layouts, and agent lifecycle stages once fixes are in place.

