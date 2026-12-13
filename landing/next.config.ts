import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Ana projedeki package-lock.json ile karışmasın: kök dizini açıkça sabitle
  outputFileTracingRoot: path.join(import.meta.dirname),
};

export default nextConfig;

