import { Router, type IRouter } from "express";
import { eq, sql, gte, desc } from "drizzle-orm";
import { db, contactsTable, companiesTable, dealsTable, activitiesTable } from "@workspace/db";
import {
  GetDashboardSummaryResponse,
  GetDealsPipelineResponse,
  GetRecentActivityResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/summary", async (_req, res): Promise<void> => {
  const [contactCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contactsTable);

  const [companyCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(companiesTable);

  const dealRows = await db
    .select({
      stage: dealsTable.stage,
      value: dealsTable.value,
    })
    .from(dealsTable);

  const totalDeals = dealRows.length;
  const wonDeals = dealRows.filter((d) => d.stage === "won").length;
  const openDeals = dealRows.filter((d) => !["won", "lost"].includes(d.stage)).length;
  const totalPipelineValue = dealRows
    .filter((d) => !["won", "lost"].includes(d.stage))
    .reduce((sum, d) => sum + (d.value != null ? parseFloat(d.value) : 0), 0);
  const wonValue = dealRows
    .filter((d) => d.stage === "won")
    .reduce((sum, d) => sum + (d.value != null ? parseFloat(d.value) : 0), 0);

  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const [newContacts] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(contactsTable)
    .where(gte(contactsTable.createdAt, startOfMonth));

  res.json(
    GetDashboardSummaryResponse.parse({
      totalContacts: contactCount.count,
      totalCompanies: companyCount.count,
      totalDeals,
      totalPipelineValue,
      wonDeals,
      wonValue,
      newContactsThisMonth: newContacts.count,
      openDeals,
    })
  );
});

router.get("/dashboard/pipeline", async (_req, res): Promise<void> => {
  const stages = ["lead", "qualified", "proposal", "negotiation", "won", "lost"];

  const dealRows = await db
    .select({
      stage: dealsTable.stage,
      value: dealsTable.value,
    })
    .from(dealsTable);

  const stageMap: Record<string, { count: number; totalValue: number }> = {};
  for (const s of stages) {
    stageMap[s] = { count: 0, totalValue: 0 };
  }

  for (const deal of dealRows) {
    const stage = deal.stage in stageMap ? deal.stage : "lead";
    if (!stageMap[stage]) stageMap[stage] = { count: 0, totalValue: 0 };
    stageMap[stage].count += 1;
    stageMap[stage].totalValue += deal.value != null ? parseFloat(deal.value) : 0;
  }

  const pipeline = stages.map((stage) => ({
    stage,
    count: stageMap[stage]?.count ?? 0,
    totalValue: stageMap[stage]?.totalValue ?? 0,
  }));

  res.json(GetDealsPipelineResponse.parse(pipeline));
});

router.get("/dashboard/recent-activity", async (_req, res): Promise<void> => {
  const rows = await db
    .select({
      id: activitiesTable.id,
      type: activitiesTable.type,
      subject: activitiesTable.subject,
      notes: activitiesTable.notes,
      contactId: activitiesTable.contactId,
      contactName: contactsTable.firstName,
      dealId: activitiesTable.dealId,
      dealTitle: dealsTable.title,
      companyId: activitiesTable.companyId,
      createdAt: activitiesTable.createdAt,
    })
    .from(activitiesTable)
    .leftJoin(contactsTable, eq(activitiesTable.contactId, contactsTable.id))
    .leftJoin(dealsTable, eq(activitiesTable.dealId, dealsTable.id))
    .orderBy(desc(activitiesTable.createdAt))
    .limit(10);

  const mapped = rows.map((r) => ({
    ...r,
    contactName: r.contactName ?? null,
    dealTitle: r.dealTitle ?? null,
  }));

  res.json(GetRecentActivityResponse.parse(mapped));
});

export default router;
