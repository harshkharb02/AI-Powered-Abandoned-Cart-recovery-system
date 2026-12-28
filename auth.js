import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import logger from "@/lib/logger";

export const { auth, handlers, signIn, signOut } = NextAuth({
  providers: [
    ...(process.env.GOOGLE_ID && process.env.GOOGLE_SECRET ? [Google({
      clientId: process.env.GOOGLE_ID,
      clientSecret: process.env.GOOGLE_SECRET,
      authorization: {
        params: {
          prompt: "consent",
          access_type: "offline",
          response_type: "code",
        },
      },
    })] : []),
    Credentials({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          if (!credentials?.email || !credentials?.password) {
            logger.warn("Login attempt with missing credentials");
            return null;
          }

          const email = credentials.email.trim().toLowerCase();
          const password = credentials.password;

          // Email format validation
          const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
          if (!emailRegex.test(email)) {
            logger.warn("Login attempt with invalid email format", { email });
            return null;
          }

          // Password length validation
          if (password.length < 6) {
            logger.warn("Login attempt with short password", { email });
            return null;
          }

          await connectDB();
          const { default: User } = await import("@/models/User");

          // Find user by email
          const user = await User.findOne({ email }).lean();

          if (!user) {
            logger.warn("Login attempt with non-existent email", { email });
            return null;
          }

          // Check if user has password (for OAuth users)
          if (!user.password) {
            logger.warn("Login attempt for OAuth user with password", {
              email,
            });
            return null;
          }

          // Verify password
          const isCorrectPassword = await bcrypt.compare(
            password,
            user.password
          );

          if (!isCorrectPassword) {
            logger.warn("Login attempt with incorrect password", { email });
            return null;
          }

          // Update last login
          await User.findByIdAndUpdate(user._id, {
            lastLogin: new Date(),
          });

          logger.info("User login successful", {
            email: user.email,
            userId: user._id.toString(),
            role: user.role,
            provider: user.provider,
          });

          return {
            id: user._id.toString(),
            email: user.email,
            name: user.name,
            image: user.image,
            emailVerified: user.emailVerified,
            provider: user.provider,
            onboardingCompleted: user.onboardingCompleted,
            role: user.role,
            permissions: user.permissions,
            subscription: user.subscription,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
          };
        } catch (error) {
          logger.error("Authentication error", {
            error: error.message,
            email: credentials?.email,
          });
          return null;
        }
      },
    }),
  ],
  callbacks: {
    authorized: async ({ auth, request: { nextUrl } }) => {
      const isLoggedIn = !!auth;
      const isOnAuth = nextUrl.pathname.startsWith("/auth");
      const isOnOnboarding = nextUrl.pathname.startsWith("/onboarding");
      const isOnAdmin = nextUrl.pathname.startsWith("/admin");

      // Allow access to auth pages
      if (isOnAuth || ["/", "/privacy-policies", "/terms-and-conditions", "/contact"].includes(nextUrl.pathname)) {
        return true;
      }

      // Allow access to onboarding pages
      if (isOnOnboarding) {
        return true;
      }

      // For admin routes, check if user is admin
      if (isOnAdmin) {
        return (
          isLoggedIn &&
          auth?.user?.role &&
          ["admin", "super-admin"].includes(auth.user.role)
        );
      }

      // For all other protected routes, require authentication
      return isLoggedIn;
    },
    async jwt({ token, user, account }) {
      // Initial sign in
      if (user) {
        token.id = user.id;
        token.emailVerified = user.emailVerified;
        token.provider = user.provider;
        token.onboardingCompleted = user.onboardingCompleted;
        token.role = user.role;
        token.permissions = user.permissions;
        token.subscription = user.subscription;
        token.createdAt = user.createdAt;
        token.updatedAt = user.updatedAt;
        token.shopify = user.shopify;
      }

      // For existing sessions, fetch user data from database
      if (token.email) {
        try {
          await connectDB();
          const { default: User } = await import("@/models/User");
          const userData = await User.findOne({ email: token.email }).lean();
          if (userData) {
            token.id = userData._id.toString();
            token.emailVerified = userData.emailVerified;
            token.provider = userData.provider;
            token.onboardingCompleted = userData.onboardingCompleted;
            token.role = userData.role;
            token.permissions = userData.permissions;
            token.subscription = userData.subscription;
            token.createdAt = userData.createdAt;
            token.updatedAt = userData.updatedAt;
            token.shopify = userData.shopify;
          }
        } catch (error) {
          logger.error("Error fetching user data in JWT callback", {
            error: error.message,
            email: token.email,
          });
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token) {
        session.user.id = token.id;
        session.user.emailVerified = token.emailVerified;
        session.user.provider = token.provider;
        session.user.onboardingCompleted = token.onboardingCompleted;
        session.user.role = token.role;
        session.user.permissions = token.permissions;
        session.user.subscription = token.subscription;
        session.user.createdAt = token.createdAt;
        session.user.updatedAt = token.updatedAt;
        session.user.shopify = token.shopify;
      }
      return session;
    },

    async signIn({ account, profile, user, credentials }) {
      // Handle credentials provider errors
      if (account.provider === "credentials") {
        if (!user) {
          // Authentication failed - we'll let NextAuth handle the error flow
          return false;
        }
        return true;
      }

      // Handle Google OAuth
      if (account.provider === "google") {
        try {
          await connectDB();
          const { default: User } = await import("@/models/User");

          const userExists = await User.findOne({
            email: profile.email,
          }).lean();

          if (!userExists) {
            // Create new user from Google with default free_trial subscription
            const newUser = await User.create({
              email: profile.email,
              name: profile.name,
              image: profile.picture,
              emailVerified: true,
              provider: "google",
              onboardingCompleted: false,
              role: "user",
              permissions: {
                viewLogs: false,
                manageUsers: false,
                manageAdmins: false,
                viewAnalytics: false,
                systemSettings: false,
              },
              subscription: {
                plan: "free_trial",
                status: "trialing",
                limits: {
                  abandonedCalls: 25,
                  abandonedSms: 0,
                  maxAgents: 1,
                  maxStores: 1,
                  hasDedicatedNumber: false,
                  hasApiAccess: false,
                  hasMultiAgent: false,
                },
                currentBillingPeriod: {
                  startDate: new Date(),
                  endDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
                  isTrial: true,
                  maxAbandonedCalls: 25,
                  maxAbandonedSms: 0,
                },
                currentPeriodUsage: {
                  abandonedCallsUsed: 0,
                  abandonedSmsUsed: 0,
                  lastUpdated: new Date(),
                },
                trialEndDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
                isTrialActive: true,
                monthlyPrice: 0,
              },
              lastLogin: new Date(),
            });

            logger.info("New user created via Google OAuth", {
              email: newUser.email,
              userId: newUser._id.toString(),
            });

            // Return user object with ID for JWT callback
            user.id = newUser._id.toString();
            user.emailVerified = newUser.emailVerified;
            user.provider = newUser.provider;
            user.onboardingCompleted = newUser.onboardingCompleted;
            user.role = newUser.role;
            user.permissions = newUser.permissions;
            user.subscription = newUser.subscription;
            user.createdAt = newUser.createdAt;
            user.updatedAt = newUser.updatedAt;
          } else {
            // Update existing user's Google info
            await User.findByIdAndUpdate(userExists._id, {
              name: profile.name,
              image: profile.picture,
              emailVerified: true,
              provider: "google",
              lastLogin: new Date(),
            });

            logger.info("Existing user logged in via Google OAuth", {
              email: userExists.email,
              userId: userExists._id.toString(),
            });

            // Return user object with ID for JWT callback
            user.id = userExists._id.toString();
            user.emailVerified = userExists.emailVerified;
            user.provider = userExists.provider;
            user.onboardingCompleted = userExists.onboardingCompleted;
            user.role = userExists.role;
            user.permissions = userExists.permissions;
            user.subscription = userExists.subscription;
            user.createdAt = userExists.createdAt;
            user.updatedAt = userExists.updatedAt;
          }

          return true;
        } catch (error) {
          logger.error("Google sign in error", {
            error: error.message,
            email: profile.email,
          });
          return false;
        }
      }

      return true;
    },
  },
  pages: {
    signIn: "/auth",
  },
  session: {
    strategy: "jwt",
    maxAge: 14 * 24 * 60 * 60, // 14 days
    updateAge: 4 * 60 * 60, // Update session every 4 hours
  },
  secret: process.env.AUTH_SECRET,
  debug: process.env.NODE_ENV === "development", // Enable debug in development
  trustHost: true, // Required for NextAuth v5
});
