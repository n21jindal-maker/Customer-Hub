import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { useGetDeal, useListActivities, useCreateActivity, useDeleteActivity, getListActivitiesQueryKey, getGetDashboardSummaryQueryKey, getGetDealsPipelineQueryKey, getListDealsQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { DealFormDialog } from "@/components/forms/deal-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Pencil, Plus, Building2, User, CalendarDays, PhoneCall, Mail, StickyNote, Trash2 } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useToast } from "@/hooks/use-toast";

const STAGE_LABELS: Record<string, string> = {
  lead: "Lead", qualified: "Qualified", proposal: "Proposal",
  negotiation: "Negotiation", won: "Closed Won", lost: "Closed Lost",
};

const STAGE_COLORS: Record<string, string> = {
  lead: "bg-slate-100 text-slate-700",
  qualified: "bg-blue-100 text-blue-700",
  proposal: "bg-violet-100 text-violet-700",
  negotiation: "bg-amber-100 text-amber-700",
  won: "bg-emerald-100 text-emerald-700",
  lost: "bg-red-100 text-red-700",
};

const ACTIVITY_ICONS: Record<string, React.ElementType> = {
  call: PhoneCall, email: Mail, meeting: CalendarDays, note: StickyNote,
};

export default function DealDetailPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0");
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [editOpen, setEditOpen] = useState(false);
  const [activityOpen, setActivityOpen] = useState(false);
  const [activityType, setActivityType] = useState("call");
  const [activitySubject, setActivitySubject] = useState("");
  const [activityNotes, setActivityNotes] = useState("");

  const { data: deal, isLoading } = useGetDeal(id, { query: { enabled: !!id } });
  const { data: activities = [] } = useListActivities({ dealId: id }, { query: { enabled: !!id } });
  const createActivity = useCreateActivity();
  const deleteActivity = useDeleteActivity();

  const handleAddActivity = () => {
    if (!activitySubject.trim()) return;
    createActivity.mutate(
      { data: { type: activityType, subject: activitySubject, notes: activityNotes || null, dealId: id } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListActivitiesQueryKey({ dealId: id }) });
          queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
          toast({ title: "Activity logged" });
          setActivitySubject("");
          setActivityNotes("");
          setActivityOpen(false);
        },
        onError: () => toast({ title: "Failed to log activity", variant: "destructive" }),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48 md:col-span-2" />
        </div>
      </div>
    );
  }

  if (!deal) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Deal not found</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/deals")}>Back to Deals</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/deals")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-bold tracking-tight">{deal.title}</h1>
          {deal.value != null && <p className="text-muted-foreground text-sm">${deal.value.toLocaleString()}</p>}
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
          <Pencil className="h-4 w-4 mr-2" />Edit
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Details</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${STAGE_COLORS[deal.stage] ?? ""}`}>
                {STAGE_LABELS[deal.stage] ?? deal.stage}
              </span>
            </div>
            {deal.value != null && (
              <div className="text-sm">
                <span className="text-muted-foreground">Value: </span>
                <span className="font-semibold">${deal.value.toLocaleString()}</span>
              </div>
            )}
            {deal.contactName && (
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground shrink-0" />
                <button className="text-primary hover:underline" onClick={() => deal.contactId && navigate(`/contacts/${deal.contactId}`)}>
                  {deal.contactName}
                </button>
              </div>
            )}
            {deal.companyName && (
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                <button className="text-primary hover:underline" onClick={() => deal.companyId && navigate(`/companies/${deal.companyId}`)}>
                  {deal.companyName}
                </button>
              </div>
            )}
            {deal.expectedCloseDate && (
              <div className="flex items-center gap-2 text-sm">
                <CalendarDays className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>Close: {format(new Date(deal.expectedCloseDate), "MMM d, yyyy")}</span>
              </div>
            )}
            {deal.notes && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground mb-1">Notes</p>
                <p className="text-sm">{deal.notes}</p>
              </div>
            )}
            <div className="pt-2 border-t text-xs text-muted-foreground">
              Created {format(new Date(deal.createdAt), "MMM d, yyyy")}
            </div>
          </CardContent>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="pb-3 flex flex-row items-center justify-between">
            <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Activity ({activities.length})</CardTitle>
            <Button variant="outline" size="sm" onClick={() => setActivityOpen(true)}>
              <Plus className="h-3.5 w-3.5 mr-1" />Log Activity
            </Button>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No activity logged yet</p>
            ) : (
              <div className="space-y-3">
                {activities.map((activity) => {
                  const Icon = ACTIVITY_ICONS[activity.type] ?? StickyNote;
                  return (
                    <div key={activity.id} className="flex items-start gap-3 group">
                      <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center shrink-0 mt-0.5">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium">{activity.subject}</p>
                        {activity.notes && <p className="text-xs text-muted-foreground mt-0.5">{activity.notes}</p>}
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {formatDistanceToNow(new Date(activity.createdAt), { addSuffix: true })}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        onClick={() => deleteActivity.mutate({ id: activity.id }, {
                          onSuccess: () => {
                            queryClient.invalidateQueries({ queryKey: getListActivitiesQueryKey({ dealId: id }) });
                            toast({ title: "Activity deleted" });
                          }
                        })}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                      </Button>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <DealFormDialog open={editOpen} onOpenChange={setEditOpen} deal={deal} />

      <Dialog open={activityOpen} onOpenChange={setActivityOpen}>
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader><DialogTitle>Log Activity</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-1.5 block">Type</label>
              <Select value={activityType} onValueChange={setActivityType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="call">Call</SelectItem>
                  <SelectItem value="email">Email</SelectItem>
                  <SelectItem value="meeting">Meeting</SelectItem>
                  <SelectItem value="note">Note</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Subject *</label>
              <Input value={activitySubject} onChange={(e) => setActivitySubject(e.target.value)} placeholder="e.g. Follow-up call" />
            </div>
            <div>
              <label className="text-sm font-medium mb-1.5 block">Notes</label>
              <Textarea value={activityNotes} onChange={(e) => setActivityNotes(e.target.value)} className="h-20" />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActivityOpen(false)}>Cancel</Button>
            <Button onClick={handleAddActivity} disabled={!activitySubject.trim() || createActivity.isPending}>
              {createActivity.isPending ? "Saving..." : "Log Activity"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
