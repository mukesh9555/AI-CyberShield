import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">
          Welcome back. This is a placeholder — detection widgets land in a later sprint.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Frontend Foundation</CardTitle>
          <CardDescription>
            Sidebar, top navigation, footer, theming, and protected routing are wired up.
            Auth pages and real data come next.
          </CardDescription>
        </CardHeader>
        <CardContent className="text-sm text-muted-foreground">
          If you can see this page with your session intact, the auth-state bootstrap and
          route guard are working correctly end-to-end.
        </CardContent>
      </Card>
    </div>
  );
}
