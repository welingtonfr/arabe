module.exports = {
  forbidden: [
    {
      name: "discord-only-in-adapter",
      severity: "error",
      from: { pathNot: "^src/(adapters/discord|composition-root\\.ts)" },
      to: { path: "node_modules/discord\\.js|^discord\\.js" },
    },
    {
      name: "domain-is-pure",
      severity: "error",
      from: { path: "^src/modules/[^/]+/domain", pathNot: "\\.test\\.ts$" },
      to: { pathNot: ["^src/modules/[^/]+/domain", "^src/shared"] },
    },
    {
      name: "application-no-infra",
      severity: "error",
      from: { path: "^src/modules/[^/]+/application" },
      to: { path: ["^src/modules/[^/]+/infra", "^src/adapters"] },
    },
    {
      name: "modules-via-public-api",
      severity: "error",
      from: { path: "^src/modules/([^/]+)/" },
      to: {
        path: "^src/modules/([^/]+)/(domain|application|infra)",
        pathNot: "^src/modules/$1/",
      },
    },
  ],
  options: { tsConfig: { fileName: "tsconfig.json" }, doNotFollow: { path: "node_modules" } },
};
