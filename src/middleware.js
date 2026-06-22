import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";

export default auth((request) => {
  const { nextUrl, auth } = request;
  const { pathname } = nextUrl;
  const hostname = request.headers.get("host");

  try {
    // Check if it's a development/local URL
    const isDevelopmentUrl =
      hostname &&
      (hostname.includes("localhost") ||
        hostname.includes("127.0.0.1") ||
        hostname.includes("ngrok.io") ||
        hostname.includes("ngrok-free.app") ||
        hostname.includes(".ngrok.io") ||
        hostname.includes(".ngrok-free.app"));

    // Handle domain routing first
    if (isDevelopmentUrl) {
      // For localhost, ngrok, and other local dev URLs, handle authentication redirects
      return handleAuthRedirects(request, auth, pathname);
    }

    // If it's the main domain, redirect everything except whitelisted routes to app subdomain
    if (
      hostname &&
      (hostname === "skiddlyai.com" || hostname === "www.skiddlyai.com")
    ) {
      // Define routes that should stay on main domain (whitelist)
      const mainDomainRoutes = [
        "/", // Homepage
        "/privacy-policies",
        "/terms-and-conditions",
      ];

      // Check if current path should stay on main domain
      if (mainDomainRoutes.some((route) => pathname === route)) {
        return NextResponse.next(); // Stay on main domain
      }

      // Everything else redirects to app subdomain
      const redirectUrl = new URL(pathname, "https://app.skiddlyai.com");
      return NextResponse.redirect(redirectUrl);
    }

    // If it's the app subdomain and root path, redirect to dashboard
    if (hostname && hostname === "app.skiddlyai.com" && pathname === "/") {
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // If it's any other domain, redirect to app subdomain
    if (hostname && hostname !== "app.skiddlyai.com") {
      const redirectUrl = new URL(pathname, "https://app.skiddlyai.com");
      return NextResponse.redirect(redirectUrl);
    }

    // For app subdomain with other paths, handle authentication redirects
    return handleAuthRedirects(request, auth, pathname);
  } catch (error) {
    console.error("Middleware error:", error);
    return NextResponse.next();
  }
});

// Handle authentication-based redirects
function handleAuthRedirects(request, auth, pathname) {
  const isLoggedIn = !!auth;
  const isOnAuth = pathname.startsWith("/auth");
  const isOnOnboarding = pathname.startsWith("/onboarding");
  const isOnAdmin = pathname.startsWith("/admin");
  const isOnHome = pathname === "/";
  const isOnPrivacyPolicies = pathname === "/privacy-policies";
  const isOnTermsAndConditions = pathname === "/terms-and-conditions";

  // If user is not logged in
  if (!isLoggedIn) {
    // Allow access to auth pages, home page, and public legal pages
    if (isOnAuth || isOnHome || isOnPrivacyPolicies || isOnTermsAndConditions) {
      return NextResponse.next();
    }
    // Redirect to auth page for all other protected routes
    return NextResponse.redirect(new URL("/auth", request.url));
  }

  // If user is logged in
  if (isLoggedIn) {
    // Redirect away from auth page
    if (isOnAuth) {
      // Check if user is super admin
      if (auth.user?.role === "super-admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
      // Check if user is regular admin
      if (auth.user?.role === "admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
      // Regular users
      if (auth.user?.onboardingCompleted) {
        return NextResponse.redirect(new URL("/dashboard", request.url));
      } else {
        return NextResponse.redirect(new URL("/onboarding", request.url));
      }
    }

    // Handle admin routes
    if (isOnAdmin) {
      if (
        !auth.user?.role ||
        !["admin", "super-admin"].includes(auth.user.role)
      ) {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
    }

    // Handle onboarding
    if (!auth.user?.onboardingCompleted && !isOnOnboarding && !isOnHome) {
      return NextResponse.redirect(new URL("/onboarding", request.url));
    }

    // If user completed onboarding and is on onboarding page, redirect to appropriate dashboard
    if (auth.user?.onboardingCompleted && isOnOnboarding) {
      // Super admin and admin users go to admin dashboard
      if (auth.user?.role === "super-admin" || auth.user?.role === "admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
      // Regular users go to regular dashboard
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Redirect root to appropriate dashboard for authenticated users
    if (isOnHome && auth.user?.onboardingCompleted) {
      // Super admin and admin users go to admin dashboard
      if (auth.user?.role === "super-admin" || auth.user?.role === "admin") {
        return NextResponse.redirect(new URL("/admin/dashboard", request.url));
      }
      // Regular users go to regular dashboard
      return NextResponse.redirect(new URL("/dashboard", request.url));
    }

    // Redirect super admin and admin users from regular dashboard to admin dashboard
    if (
      pathname === "/dashboard" &&
      (auth.user?.role === "super-admin" || auth.user?.role === "admin")
    ) {
      return NextResponse.redirect(new URL("/admin/dashboard", request.url));
    }
  }

  return NextResponse.next();
}

export const config = {
  runtime: "nodejs",
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - sitemap.xml, robots.txt (metadata files)
     * - static files (images, icons, etc.)
     */
    "/((?!api|_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt|.*\\.png|.*\\.jpg|.*\\.jpeg|.*\\.gif|.*\\.svg|.*\\.ico|.*\\.webp).*)",
  ],
};
