import { useGetDashboardSummary, useGetDealsPipeline, useGetRecentActivity } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Building2, Briefcase, TrendingUp, PhoneCall, Mail, CalendarDays, StickyNote } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

function StatCard({ title, value, sub, icon: Icon, loading }: { title: string; value: string | number; sub?: string; icon: React.ElementType; loading?: boolean }) {
  return (
    <Card>
      <CardContent className="pt-6">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            {loading ? (
              <Skeleton className="h-8 w-20 mt-1" />
            ) : (
              <p className="text-2xl font-bold mt-1">{value}</p>
            )}
            {sub && <p className="text-xs text-muted-foreground mt-1">{sub}</p>}
          </div>
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

const STAGE_LABELS: Record<string, string> = {
  lead: "Lead",
  qualified: "Qualified",
  proposal: "Proposal",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

const STAGE_COLORS: Record<string, string> = {
  lead: "bg-slate-100 dark:bg-slate-800",
  qualified: "bg-blue-100 dark:bg-blue-900/30",
  proposal: "bg-violet-100 dark:bg-violet-900/30",
  negotiation: "bg-amber-100 dark:bg-amber-900/30",
  won: "bg-emerald-100 dark:bg-emerald-900/30",
  lost: "bg-red-100 dark:bg-red-900/30",
};

const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  call: PhoneCall,
  email: Mail,
  meeting: CalendarDays,
  note: StickyNote,
};

function formatCurrency(v: number) {
  if (v >= 1000000) return `$${(v / 1000000).toFixed(1)}M`;
  if (v >= 1000) return `$${(v / 1000).toFixed(0)}K`;
  return `$${v.toLocaleString()}`;
}

export default function DashboardPage() {
  const { data: summary, isLoading: summaryLoading } = useGetDashboardSummary();
  const { data: pipeline = [], isLoading: pipelineLoading } = useGetDealsPipeline();
  const { data: recentActivity = [], isLoading: activityLoading } = useGetRecentActivity();

  const maxCount = Math.max(...pipeline.map((s) => s.count), 1);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground text-sm mt-1">Your sales pipeline at a glance</p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Total Contacts"
          value={summary?.totalContacts ?? 0}
          sub={`+${summary?.newContactsThisMonth ?? 0} this month`}
          icon={Users}
          loading={summaryLoading}
        />
        <StatCard
          title="Companies"
          value={summary?.totalCompanies ?? 0}
          icon={Building2}
          loading={summaryLoading}
        />
        <StatCard
          title="Open Deals"
          value={summary?.openDeals ?? 0}
          sub={formatCurrency(summary?.totalPipelineValue ?? 0) + " pipeline"}
          icon={Briefcase}
          loading={summaryLoading}
        />
        <StatCard
          title="Revenue Won"
          value={formatCurrency(summary?.wonValue ?? 0)}
          sub={`${summary?.wonDeals ?? 0} closed won`}
          icon={TrendingUp}
          loading={summaryLoading}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pipeline */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Deal Pipeline</CardTitle>
          </CardHeader>
          <CardContent>
            {pipelineLoading ? (
              <div className="space-y-3">
                {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-10 w-full" />)}
              </div>
            ) : (
              <div className="space-y-3">
                {pipeline.map((stage) => (
                  <div key={stage.stage} className="flex items-center gap-3">
                    <span className="text-sm font-medium w-24 shrink-0">{STAGE_LABELS[stage.stage] ?? stage.stage}</span>
                    <div className="flex-1 h-8 rounded-md overflow-hidden bg-muted relative">
                      <div
                        className={`h-full ${STAGE_COLORS[stage.stage] ?? "bg-primary/20"} transition-all`}
                        style={{ width: `${(stage.count / maxCount) * 100}%`, minWidth: stage.count > 0 ? "2rem" : "0" }}
                      />
                      <div className="absolute inset-0 flex items-center px-3 gap-2">
                        <span className="text-xs font-semibold">{stage.count} {stage.count === 1 ? "deal" : "deals"}</span>
                        {stage.totalValue > 0 && (
                          <span className="text-xs text-muted-foreground">{formatCurrency(stage.totalValue)}</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Recent Activity */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base font-semibold">Recent Activity</CardTitle>
          </CardHeader>
          <CardContent>
            {activityLoading ? (
              <div className="space-y-3">
                {[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : recentActivity.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4 text-center">No activity yet</p>
            ) : (
              <div className="space-y-3">
                {recentActivity.slice(0, 8).map((activity) => {
                  const Icon = ACTIVITY_ICONS[activity.type] ?? StickyNote;
                  return (
                    <div key={activity.id} className="flex items-start gap-3">
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-snug truncate">{activity.subject}</p>
                        <p className="text-xs text-muted-foreground">
                          {activity.contactName && <span>{activity.contactName} · </span>}
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
