/** @type {import('next').NextConfig} */
const nextConfig = {
  /* Remote Images Config */
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "i.ibb.co",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "res.cloudinary.com",
        pathname: "/**",
      },
      {
        protocol: "https",
        hostname: "**",
        pathname: "**",
      },
    ],
  },

  output: "standalone",
  serverExternalPackages: ["@react-pdf/renderer"],
  async rewrites() {
    return [
      {
        source: "/shaldaMJ.ttf",
        destination: "/ShaldaMJ.ttf",
      },
    ];
  },
  async headers() {
    return [
      {
        source: "/dashboard/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate, proxy-revalidate",
          },
          { key: "Pragma", value: "no-cache" },
          { key: "Expires", value: "0" },
        ],
      },
      {
        source: "/login",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate, proxy-revalidate",
          },
        ],
      },
      {
        source: "/api/auth/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "no-store, no-cache, must-revalidate",
          },
        ],
      },
    ];
  },
  experimental: {
    staleTimes: {
      dynamic: 0, // Never serve stale dynamic/auth routes from Client Router Cache after deployments
      static: 180, // Keep static/ISR pages cached briefly without holding stale auth state
    },
    cpus: 1, // এটি সরাসরি Next.js কে ১টি কোর ব্যবহারে বাধ্য করবে
    workerThreads: false, // মাল্টি-থ্রেডিং বন্ধ রাখবে যাতে EAGAIN এরর না আসে
    serverActions: {
      bodySizeLimit: "10mb",
    },
  },
};

export default nextConfig;
