import { useState } from "react";
import { useLocation, useParams } from "wouter";
import { useGetCompany, useListContacts, useListDeals } from "@workspace/api-client-react";
import { CompanyFormDialog } from "@/components/forms/company-form";
import { DealFormDialog } from "@/components/forms/deal-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowLeft, Pencil, Plus, Globe, Phone, MapPin, Building2, Mail, User, Briefcase } from "lucide-react";
import { format } from "date-fns";
import type { Company } from "@workspace/api-client-react/src/generated/api.schemas";

const DEAL_STAGE_COLORS: Record<string, string> = {
  lead: "bg-slate-100 text-slate-700",
  qualified: "bg-blue-100 text-blue-700",
  proposal: "bg-violet-100 text-violet-700",
  negotiation: "bg-amber-100 text-amber-700",
  won: "bg-emerald-100 text-emerald-700",
  lost: "bg-red-100 text-red-700",
};

const STATUS_COLORS: Record<string, string> = {
  lead: "bg-slate-100 text-slate-700",
  prospect: "bg-blue-100 text-blue-700",
  customer: "bg-emerald-100 text-emerald-700",
  churned: "bg-red-100 text-red-700",
};

export default function CompanyDetailPage() {
  const params = useParams<{ id: string }>();
  const id = parseInt(params.id ?? "0");
  const [, navigate] = useLocation();

  const [editOpen, setEditOpen] = useState(false);
  const [dealDialogOpen, setDealDialogOpen] = useState(false);

  const { data: company, isLoading } = useGetCompany(id, { query: { enabled: !!id } });
  const { data: contacts = [] } = useListContacts({ companyId: id }, { query: { enabled: !!id } });
  const { data: deals = [] } = useListDeals({ companyId: id }, { query: { enabled: !!id } });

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

  if (!company) {
    return (
      <div className="text-center py-16">
        <p className="text-muted-foreground">Company not found</p>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/companies")}>Back to Companies</Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Button variant="ghost" size="icon" onClick={() => navigate("/companies")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm shrink-0">
            {company.name.charAt(0)}
          </div>
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight">{company.name}</h1>
            {company.industry && <p className="text-muted-foreground text-sm">{company.industry}</p>}
          </div>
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
            {company.website && (
              <div className="flex items-center gap-2 text-sm">
                <Globe className="h-4 w-4 text-muted-foreground shrink-0" />
                <a href={company.website} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline truncate">
                  {company.website.replace(/^https?:\/\//, "")}
                </a>
              </div>
            )}
            {company.phone && (
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{company.phone}</span>
              </div>
            )}
            {company.address && (
              <div className="flex items-center gap-2 text-sm">
                <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{company.address}</span>
              </div>
            )}
            {company.size && (
              <div className="flex items-center gap-2 text-sm">
                <Building2 className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{company.size} employees</span>
              </div>
            )}
            {company.notes && (
              <div className="pt-2 border-t">
                <p className="text-xs text-muted-foreground mb-1">Notes</p>
                <p className="text-sm">{company.notes}</p>
              </div>
            )}
            <div className="pt-2 border-t text-xs text-muted-foreground">
              Added {format(new Date(company.createdAt), "MMM d, yyyy")}
            </div>
          </CardContent>
        </Card>

        <div className="md:col-span-2 space-y-6">
          {/* Contacts */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Contacts ({contacts.length})</CardTitle>
            </CardHeader>
            <CardContent>
              {contacts.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No contacts linked to this company</p>
              ) : (
                <div className="space-y-2">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between p-3 rounded-md border hover:bg-muted/20 cursor-pointer transition-colors"
                      onClick={() => navigate(`/contacts/${contact.id}`)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary font-semibold text-sm shrink-0">
                          {contact.firstName[0]}{contact.lastName[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="font-medium text-sm">{contact.firstName} {contact.lastName}</p>
                          {contact.title && <p className="text-xs text-muted-foreground truncate">{contact.title}</p>}
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize shrink-0 ml-2 ${STATUS_COLORS[contact.status] ?? ""}`}>
                        {contact.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Deals */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">Deals ({deals.length})</CardTitle>
              <Button variant="outline" size="sm" onClick={() => setDealDialogOpen(true)}>
                <Plus className="h-3.5 w-3.5 mr-1" />Add Deal
              </Button>
            </CardHeader>
            <CardContent>
              {deals.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No deals yet</p>
              ) : (
                <div className="space-y-2">
                  {deals.map((deal) => (
                    <div
                      key={deal.id}
                      className="flex items-center justify-between p-3 rounded-md border hover:bg-muted/20 cursor-pointer transition-colors"
                      onClick={() => navigate(`/deals/${deal.id}`)}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Briefcase className="h-4 w-4 text-muted-foreground shrink-0" />
                        <div className="min-w-0">
                          <p className="font-medium text-sm truncate">{deal.title}</p>
                          {deal.value && <p className="text-xs text-muted-foreground">${deal.value.toLocaleString()}</p>}
                        </div>
                      </div>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium capitalize shrink-0 ml-2 ${DEAL_STAGE_COLORS[deal.stage] ?? ""}`}>
                        {deal.stage}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <CompanyFormDialog open={editOpen} onOpenChange={setEditOpen} company={company} />
      <DealFormDialog open={dealDialogOpen} onOpenChange={setDealDialogOpen} defaultCompanyId={id} />
    </div>
  );
}
