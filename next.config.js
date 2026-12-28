import path from "path";
import { fileURLToPath } from "url";

const projectRoot = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Enable standalone output for Docker
  ...(process.env.VERCEL ? {} : { output: "standalone" }),

  // Enable source maps for client-side code in production
  productionBrowserSourceMaps: !process.env.VERCEL,

  // A package-lock.json in the user home directory makes Turbopack treat
  // C:\Users\Lenovo as the workspace. Pin the root to this project.
  // Declaring turbopack also keeps the webpack block below from warning
  // during `next dev --turbopack`. Production builds still use webpack.
  turbopack: {
    root: projectRoot,
  },

  // Custom webpack configuration for enhanced debugging
  webpack: (config, { dev, isServer, buildId }) => {
    if (process.env.VERCEL) return config;
    // Enable source maps for both development and production
    if (dev) {
      config.devtool = "cheap-module-source-map";
    } else {
      // Production source maps for both client and server
      config.devtool = isServer ? "source-map" : "hidden-source-map";
    }

    // Enhanced error reporting
    config.stats = {
      errorDetails: true,
      colors: true,
      chunks: false,
      modules: false,
      children: false,
    };

    // Preserve original file names in stack traces
    config.optimization = {
      ...config.optimization,
      moduleIds: dev ? "named" : "deterministic",
      chunkIds: dev ? "named" : "deterministic",
    };

    return config;
  },
};

export default nextConfig;
