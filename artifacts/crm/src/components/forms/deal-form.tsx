import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useCreateDeal, useUpdateDeal, useListCompanies, useListContacts, getListDealsQueryKey, getGetDealQueryKey, getGetCompanyQueryKey, getGetContactQueryKey, getGetDashboardSummaryQueryKey, getGetDealsPipelineQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Deal } from "@workspace/api-client-react/src/generated/api.schemas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { cn } from "@/lib/utils";

const formSchema = z.object({
  title: z.string().min(1, "Deal title is required"),
  value: z.coerce.number().optional().nullable(),
  stage: z.string().default("lead"),
  contactId: z.coerce.number().optional().nullable(),
  companyId: z.coerce.number().optional().nullable(),
  expectedCloseDate: z.date().optional().nullable(),
  notes: z.string().optional(),
});

type FormData = z.infer<typeof formSchema>;

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  deal?: Deal;
  defaultCompanyId?: number;
  defaultContactId?: number;
}

export function DealFormDialog({ open, onOpenChange, deal, defaultCompanyId, defaultContactId }: Props) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const createDeal = useCreateDeal();
  const updateDeal = useUpdateDeal();
  const { data: companies = [] } = useListCompanies({}, { query: { enabled: open } });
  const { data: contacts = [] } = useListContacts({}, { query: { enabled: open } });

  const isEdit = !!deal;

  const form = useForm<FormData>({
    resolver: zodResolver(formSchema),
    defaultValues: {
      title: "",
      value: null,
      stage: "lead",
      contactId: defaultContactId || null,
      companyId: defaultCompanyId || null,
      expectedCloseDate: null,
      notes: "",
    },
  });

  useEffect(() => {
    if (deal && open) {
      form.reset({
        title: deal.title,
        value: deal.value || null,
        stage: deal.stage,
        contactId: deal.contactId || null,
        companyId: deal.companyId || null,
        expectedCloseDate: deal.expectedCloseDate ? new Date(deal.expectedCloseDate) : null,
        notes: deal.notes || "",
      });
    } else if (!open) {
      form.reset({
        title: "",
        value: null,
        stage: "lead",
        contactId: defaultContactId || null,
        companyId: defaultCompanyId || null,
        expectedCloseDate: null,
        notes: "",
      });
    }
  }, [deal, open, form, defaultContactId, defaultCompanyId]);

  const onSubmit = (data: FormData) => {
    const payload = {
      ...data,
      value: data.value || null,
      contactId: data.contactId || null,
      companyId: data.companyId || null,
      expectedCloseDate: data.expectedCloseDate ? data.expectedCloseDate.toISOString().split('T')[0] : null,
    };

    const invalidateQueries = () => {
      queryClient.invalidateQueries({ queryKey: getListDealsQueryKey() });
      if (data.companyId) queryClient.invalidateQueries({ queryKey: getGetCompanyQueryKey(data.companyId) });
      if (data.contactId) queryClient.invalidateQueries({ queryKey: getGetContactQueryKey(data.contactId) });
      queryClient.invalidateQueries({ queryKey: getGetDashboardSummaryQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDealsPipelineQueryKey() });
    };

    if (isEdit) {
      updateDeal.mutate(
        { id: deal.id, data: payload },
        {
          onSuccess: (updated) => {
            queryClient.setQueryData(getGetDealQueryKey(updated.id), updated);
            invalidateQueries();
            toast({ title: "Deal updated" });
            onOpenChange(false);
          },
          onError: () => toast({ title: "Failed to update deal", variant: "destructive" }),
        }
      );
    } else {
      createDeal.mutate(
        { data: payload },
        {
          onSuccess: () => {
            invalidateQueries();
            toast({ title: "Deal created" });
            onOpenChange(false);
          },
          onError: () => toast({ title: "Failed to create deal", variant: "destructive" }),
        }
      );
    }
  };

  const isPending = createDeal.isPending || updateDeal.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit Deal" : "Add Deal"}</DialogTitle>
        </DialogHeader>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="title"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Deal Name *</FormLabel>
                  <FormControl>
                    <Input {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="value"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Amount ($)</FormLabel>
                    <FormControl>
                      <Input 
                        type="number" 
                        {...field} 
                        value={field.value ?? ""} 
                        onChange={(e) => field.onChange(e.target.value === "" ? null : e.target.value)} 
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="stage"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Pipeline Stage</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="lead">Lead</SelectItem>
                        <SelectItem value="qualified">Qualified</SelectItem>
                        <SelectItem value="proposal">Proposal</SelectItem>
                        <SelectItem value="negotiation">Negotiation</SelectItem>
                        <SelectItem value="won">Closed Won</SelectItem>
                        <SelectItem value="lost">Closed Lost</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="companyId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Company</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(val === "none" ? null : parseInt(val))} 
                      value={field.value?.toString() || "none"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select company" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {companies.map(c => (
                          <SelectItem key={c.id} value={c.id.toString()}>{c.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="contactId"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Primary Contact</FormLabel>
                    <Select 
                      onValueChange={(val) => field.onChange(val === "none" ? null : parseInt(val))} 
                      value={field.value?.toString() || "none"}
                    >
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select contact" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="none">None</SelectItem>
                        {contacts.map(c => (
                          <SelectItem key={c.id} value={c.id.toString()}>{c.firstName} {c.lastName}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="expectedCloseDate"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Expected Close Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full pl-3 text-left font-normal",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value || undefined}
                        onSelect={field.onChange}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="notes"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Notes</FormLabel>
                  <FormControl>
                    <Textarea {...field} className="h-20" />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
              <Button type="submit" disabled={isPending}>{isPending ? "Saving..." : "Save Deal"}</Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
