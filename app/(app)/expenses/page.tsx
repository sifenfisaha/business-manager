import { desc } from "drizzle-orm";
import { Wallet } from "lucide-react";

import { deleteExpense } from "@/app/actions/expenses";
import { DeleteButton } from "@/components/delete-button";
import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { db } from "@/lib/db";
import { expenses } from "@/lib/db/schema";
import { formatBirr, formatDate } from "@/lib/format";

import { ExpenseForm } from "./expense-form";

export const metadata = { title: "Expenses" };

export default async function ExpensesPage() {
  const rows = await db.select().from(expenses).orderBy(desc(expenses.spentAt));
  const total = rows.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Expenses"
        description="Running costs that aren't part of a product — rent, utilities, salaries. These turn gross profit into net profit."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Record an expense" />
          <CardBody>
            <ExpenseForm />
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="History"
            action={
              <span className="tabular text-sm font-medium">
                Total {formatBirr(total)}
              </span>
            }
          />
          {rows.length === 0 ? (
            <EmptyState
              icon={Wallet}
              title="No expenses recorded"
              description="Add your running costs on the left to see accurate net profit."
            />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Date</TH>
                  <TH>Category</TH>
                  <TH>Notes</TH>
                  <TH className="text-right">Amount</TH>
                  <TH></TH>
                </TR>
              </THead>
              <tbody>
                {rows.map((e) => (
                  <TR key={e.id}>
                    <TD className="whitespace-nowrap text-muted">
                      {formatDate(e.spentAt)}
                    </TD>
                    <TD>
                      <Badge tone="neutral">{e.category}</Badge>
                    </TD>
                    <TD className="max-w-xs truncate text-muted">
                      {e.notes || "—"}
                    </TD>
                    <TD className="tabular text-right font-medium">
                      {formatBirr(e.amount)}
                    </TD>
                    <TD>
                      <div className="flex justify-end">
                        <DeleteButton
                          action={deleteExpense}
                          id={e.id}
                          srLabel="Delete expense"
                        />
                      </div>
                    </TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </Card>
      </div>
    </div>
  );
}
