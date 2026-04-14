import { Router, type IRouter } from "express";
import { eq, and, desc } from "drizzle-orm";
import { db, activitiesTable, contactsTable, dealsTable } from "@workspace/db";
import {
  ListActivitiesQueryParams,
  CreateActivityBody,
  DeleteActivityParams,
  ListActivitiesResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/activities", async (req, res): Promise<void> => {
  const query = ListActivitiesQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { contactId, dealId, limit } = query.data;

  const baseQuery = db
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
    .where(
      and(
        contactId != null ? eq(activitiesTable.contactId, contactId) : undefined,
        dealId != null ? eq(activitiesTable.dealId, dealId) : undefined
      )
    )
    .orderBy(desc(activitiesTable.createdAt))
    .limit(limit ?? 50);

  const rows = await baseQuery;

  const mapped = rows.map((r) => ({
    ...r,
    contactName: r.contactName ?? null,
    dealTitle: r.dealTitle ?? null,
  }));

  res.json(ListActivitiesResponse.parse(mapped));
});

router.post("/activities", async (req, res): Promise<void> => {
  const parsed = CreateActivityBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [activity] = await db.insert(activitiesTable).values(parsed.data).returning();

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
    .where(eq(activitiesTable.id, activity.id));

  const row = rows[0];
  res.status(201).json({
    ...row,
    contactName: row.contactName ?? null,
    dealTitle: row.dealTitle ?? null,
  });
});

router.delete("/activities/:id", async (req, res): Promise<void> => {
  const params = DeleteActivityParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(activitiesTable)
    .where(eq(activitiesTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Activity not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
