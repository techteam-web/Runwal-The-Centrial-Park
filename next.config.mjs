/** @type {import('next').NextConfig} */
const nextConfig = {
  // The 3 BHK unit was renamed 3.5 BHK; keep links to the old URL working.
  async redirects() {
    return [
      { source: "/tour/3-bhk", destination: "/tour/3-5-bhk", permanent: true },
    ];
  },
};

export default nextConfig;
