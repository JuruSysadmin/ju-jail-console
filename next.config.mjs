/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["@ju-jail2/sdk"],
  experimental: {
    swcPlugins: [
      ["fluentui-next-appdir-directive", { paths: ["@griffel", "@fluentui"] }],
    ],
  },
};

export default nextConfig;
