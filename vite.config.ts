export default {
  base: "./",
  build: {
    target: "es2020",
    assetsInlineLimit: (path: string) =>
      path.endsWith("/commercial.png") || path.endsWith("/coal.png")
        ? true
        : undefined,
  },
  define: {
    "import.meta.env.VITE_VERSION": JSON.stringify(
      process.env.npm_package_version ?? "dev",
    ),
    "import.meta.env.VITE_BUILD": JSON.stringify(
      process.env.GITHUB_SHA?.slice(0, 7) ?? "local",
    ),
  },
};
