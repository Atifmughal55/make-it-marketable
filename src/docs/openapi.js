// [method, path, tag, summary, login lazmi?, body fields, query fields]
const routes = [
  [
    "post",
    "/auth/register",
    "Auth",
    "Signup",
    false,
    ["name", "email", "password"],
  ],
  ["post", "/auth/login", "Auth", "Login", false, ["email", "password"]],
  [
    "post",
    "/auth/google/token",
    "Auth",
    "Mobile Google login",
    false,
    ["idToken"],
  ],
  [
    "post",
    "/auth/refresh",
    "Auth",
    "Naye tokens (mobile)",
    false,
    ["refreshToken"],
  ],
  ["post", "/auth/logout", "Auth", "Logout", true, ["refreshToken"]],
  ["get", "/auth/me", "Auth", "Current user", true],
  [
    "delete",
    "/auth/me",
    "Auth",
    "Account delete",
    true,
    ["password", "confirm"],
  ],
  [
    "post",
    "/auth/resend-verification",
    "Auth",
    "Verification email dobara",
    true,
  ],
  [
    "post",
    "/auth/forgot-password",
    "Auth",
    "Reset link bhejo",
    false,
    ["email"],
  ],

  [
    "get",
    "/apps",
    "Apps",
    "List aur filters",
    true,
    null,
    [
      "search",
      "platform",
      "country",
      "category",
      "appType",
      "developer",
      "sortBy",
      "order",
      "minRating",
      "page",
      "limit",
    ],
  ],
  [
    "get",
    "/apps/compare",
    "Apps",
    "Compare (ids comma se)",
    true,
    null,
    ["ids", "country"],
  ],
  [
    "get",
    "/apps/rankings",
    "Apps",
    "Top charts",
    true,
    null,
    ["country", "platform", "chartType"],
  ],
  ["get", "/apps/{id}", "Apps", "App detail", true],
  ["get", "/apps/{id}/overview", "Apps", "Overview", true],
  ["get", "/apps/{id}/growth", "Apps", "Growth", true, null, ["country"]],

  ["get", "/admin/stats", "Admin", "Stats", true],
  ["get", "/admin/users", "Admin", "Users", true, null, ["search", "page"]],
  [
    "patch",
    "/admin/users/{id}",
    "Admin",
    "User update",
    true,
    ["role", "isActive"],
  ],
  ["post", "/admin/users/{id}/restore", "Admin", "User restore", true],
  [
    "patch",
    "/admin/apps/{id}",
    "Admin",
    "App update",
    true,
    ["title", "developer", "category", "appType"],
  ],
  ["delete", "/admin/apps/{id}", "Admin", "App delete", true],
  ["get", "/admin/runs", "Admin", "Collection runs", true],
  ["post", "/admin/collect", "Admin", "Collection chalao", true],
  ["get", "/admin/countries", "Admin", "Countries", true],
];

const text = { type: "string" };
const paths = {};

for (const [method, path, tag, summary, auth, body, query = []] of routes) {
  const parameters = [
    ...(path.includes("{id}")
      ? [{ name: "id", in: "path", required: true, schema: text }]
      : []),
    ...query.map((name) => ({ name, in: "query", schema: text })),
    ...(path.startsWith("/auth")
      ? [{ name: "X-Client", in: "header", schema: text }]
      : []),
  ];

  paths[path] ??= {};
  paths[path][method] = {
    tags: [tag],
    summary,
    parameters,
    ...(auth && { security: [{ bearer: [] }] }),
    ...(body && {
      requestBody: {
        content: {
          "application/json": {
            schema: {
              type: "object",
              properties: Object.fromEntries(body.map((k) => [k, text])),
            },
          },
        },
      },
    }),
    responses: { 200: { description: "Success" } },
  };
}

export default {
  openapi: "3.0.3",
  info: { title: "Make it Marketable API", version: "1.0.0" },
  servers: [{ url: "/api/v1" }],
  components: {
    securitySchemes: { bearer: { type: "http", scheme: "bearer" } },
  },
  paths,
};
