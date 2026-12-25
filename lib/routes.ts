export const ROUTE_GROUPS = [
  { title: "Product", links: [
    { href: "/app", label: "App home" },
    { href: "/app/intake", label: "Intake" },
    { href: "/app/triage", label: "Triage" },
    { href: "/app/queue", label: "Live queue" },
    { href: "/app/status", label: "Patient view" },
    { href: "/admin", label: "Admin" },
    { href: "/audit", label: "Audit" },
  ] },
  { title: "Start here", links: [
    { href: "/", label: "Home" },
    { href: "/features", label: "Features" },
    { href: "/demo-user", label: "User demo" },
    { href: "/demo-admin", label: "Admin demo" },
    { href: "/docs", label: "Docs" },
  ] },
  { title: "How it works", links: [
    { href: "/architecture", label: "Architecture" },
    { href: "/data", label: "Data" },
    { href: "/security", label: "Security" },
    { href: "/prompt", label: "Build prompt" },
  ] },
  { title: "Business", links: [
    { href: "/presentation", label: "Presentation" },
    { href: "/pitchdeck", label: "Pitch deck" },
    { href: "/launch", label: "Launch plan" },
  ] },
];
export const ALL_ROUTES = ROUTE_GROUPS.flatMap((g) => g.links.map((l) => l.href));
