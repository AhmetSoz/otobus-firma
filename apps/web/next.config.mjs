/** @type {import('next').NextConfig} */
const nextConfig = {
  transpilePackages: ['@otobus/ui', '@otobus/validators', '@otobus/types', '@otobus/api-client'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'images.unsplash.com' },
      { protocol: 'https', hostname: 'picsum.photos' },
    ],
  },
};

export default nextConfig;
