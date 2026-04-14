import { Router, type IRouter } from "express";
import { eq, and } from "drizzle-orm";
import { db, dealsTable, contactsTable, companiesTable } from "@workspace/db";
import {
  ListDealsQueryParams,
  CreateDealBody,
  GetDealParams,
  GetDealResponse,
  UpdateDealParams,
  UpdateDealBody,
  UpdateDealResponse,
  DeleteDealParams,
  ListDealsResponse,
} from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/deals", async (req, res): Promise<void> => {
  const query = ListDealsQueryParams.safeParse(req.query);
  if (!query.success) {
    res.status(400).json({ error: query.error.message });
    return;
  }

  const { stage, contactId, companyId } = query.data;

  const rows = await db
    .select({
      id: dealsTable.id,
      title: dealsTable.title,
      value: dealsTable.value,
      stage: dealsTable.stage,
      contactId: dealsTable.contactId,
      contactName: contactsTable.firstName,
      companyId: dealsTable.companyId,
      companyName: companiesTable.name,
      expectedCloseDate: dealsTable.expectedCloseDate,
      notes: dealsTable.notes,
      createdAt: dealsTable.createdAt,
      updatedAt: dealsTable.updatedAt,
    })
    .from(dealsTable)
    .leftJoin(contactsTable, eq(dealsTable.contactId, contactsTable.id))
    .leftJoin(companiesTable, eq(dealsTable.companyId, companiesTable.id))
    .where(
      and(
        stage ? eq(dealsTable.stage, stage) : undefined,
        contactId != null ? eq(dealsTable.contactId, contactId) : undefined,
        companyId != null ? eq(dealsTable.companyId, companyId) : undefined
      )
    )
    .orderBy(dealsTable.createdAt);

  const mapped = rows.map((r) => ({
    ...r,
    value: r.value != null ? parseFloat(r.value) : null,
    contactName: r.contactName ? r.contactName : null,
  }));

  res.json(ListDealsResponse.parse(mapped));
});

router.post("/deals", async (req, res): Promise<void> => {
  const parsed = CreateDealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [deal] = await db.insert(dealsTable).values({
    ...parsed.data,
    value: parsed.data.value != null ? String(parsed.data.value) : null,
  }).returning();

  const rows = await db
    .select({
      id: dealsTable.id,
      title: dealsTable.title,
      value: dealsTable.value,
      stage: dealsTable.stage,
      contactId: dealsTable.contactId,
      contactName: contactsTable.firstName,
      companyId: dealsTable.companyId,
      companyName: companiesTable.name,
      expectedCloseDate: dealsTable.expectedCloseDate,
      notes: dealsTable.notes,
      createdAt: dealsTable.createdAt,
      updatedAt: dealsTable.updatedAt,
    })
    .from(dealsTable)
    .leftJoin(contactsTable, eq(dealsTable.contactId, contactsTable.id))
    .leftJoin(companiesTable, eq(dealsTable.companyId, companiesTable.id))
    .where(eq(dealsTable.id, deal.id));

  const row = rows[0];
  res.status(201).json(GetDealResponse.parse({
    ...row,
    value: row.value != null ? parseFloat(row.value) : null,
    contactName: row.contactName ?? null,
  }));
});

router.get("/deals/:id", async (req, res): Promise<void> => {
  const params = GetDealParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const rows = await db
    .select({
      id: dealsTable.id,
      title: dealsTable.title,
      value: dealsTable.value,
      stage: dealsTable.stage,
      contactId: dealsTable.contactId,
      contactName: contactsTable.firstName,
      companyId: dealsTable.companyId,
      companyName: companiesTable.name,
      expectedCloseDate: dealsTable.expectedCloseDate,
      notes: dealsTable.notes,
      createdAt: dealsTable.createdAt,
      updatedAt: dealsTable.updatedAt,
    })
    .from(dealsTable)
    .leftJoin(contactsTable, eq(dealsTable.contactId, contactsTable.id))
    .leftJoin(companiesTable, eq(dealsTable.companyId, companiesTable.id))
    .where(eq(dealsTable.id, params.data.id));

  if (!rows[0]) {
    res.status(404).json({ error: "Deal not found" });
    return;
  }

  const row = rows[0];
  res.json(GetDealResponse.parse({
    ...row,
    value: row.value != null ? parseFloat(row.value) : null,
    contactName: row.contactName ?? null,
  }));
});

router.patch("/deals/:id", async (req, res): Promise<void> => {
  const params = UpdateDealParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const parsed = UpdateDealBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [updated] = await db
    .update(dealsTable)
    .set({
      ...parsed.data,
      value: parsed.data.value != null ? String(parsed.data.value) : parsed.data.value,
      updatedAt: new Date(),
    })
    .where(eq(dealsTable.id, params.data.id))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Deal not found" });
    return;
  }

  const rows = await db
    .select({
      id: dealsTable.id,
      title: dealsTable.title,
      value: dealsTable.value,
      stage: dealsTable.stage,
      contactId: dealsTable.contactId,
      contactName: contactsTable.firstName,
      companyId: dealsTable.companyId,
      companyName: companiesTable.name,
      expectedCloseDate: dealsTable.expectedCloseDate,
      notes: dealsTable.notes,
      createdAt: dealsTable.createdAt,
      updatedAt: dealsTable.updatedAt,
    })
    .from(dealsTable)
    .leftJoin(contactsTable, eq(dealsTable.contactId, contactsTable.id))
    .leftJoin(companiesTable, eq(dealsTable.companyId, companiesTable.id))
    .where(eq(dealsTable.id, updated.id));

  const row = rows[0];
  res.json(UpdateDealResponse.parse({
    ...row,
    value: row.value != null ? parseFloat(row.value) : null,
    contactName: row.contactName ?? null,
  }));
});

router.delete("/deals/:id", async (req, res): Promise<void> => {
  const params = DeleteDealParams.safeParse(req.params);
  if (!params.success) {
    res.status(400).json({ error: params.error.message });
    return;
  }

  const [deleted] = await db
    .delete(dealsTable)
    .where(eq(dealsTable.id, params.data.id))
    .returning();

  if (!deleted) {
    res.status(404).json({ error: "Deal not found" });
    return;
  }

  res.sendStatus(204);
});

export default router;
