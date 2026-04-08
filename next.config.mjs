/** @type {import('next').NextConfig} */
const nextConfig = {
  // Prisma needs to be treated as an external package in server components
  serverExternalPackages: ["@prisma/client", "prisma"],
  // Allow proxy access for browser preview
  allowedDevOrigins: ["127.0.0.1"],
};

export default nextConfig;
