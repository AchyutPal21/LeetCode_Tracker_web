import { StatsCards } from "@/components/dashboard/stats-cards";
import { Heatmap } from "@/components/dashboard/heatmap";

export default function DashboardPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground text-sm">
          Your LeetCode solving progress at a glance.
        </p>
      </div>

      <StatsCards />
      <Heatmap />
    </div>
  );
}
