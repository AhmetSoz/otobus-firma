/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@otobus/ui', '@otobus/validators', '@otobus/types', '@otobus/api-client'],
  devIndicators: false,
};

export default nextConfig;
