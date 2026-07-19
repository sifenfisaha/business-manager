import { asc } from "drizzle-orm";
import { redirect } from "next/navigation";

import { Badge } from "@/components/ui/badge";
import { Card, CardBody, CardHeader } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Table, TD, TH, THead, TR } from "@/components/ui/table";
import { requireUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { formatDate } from "@/lib/format";

import { TeamForm } from "./team-form";

export const metadata = { title: "Team" };

export default async function TeamPage() {
  const current = await requireUser();
  if (current.role !== "owner") redirect("/dashboard");

  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.createdAt));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description="People who can sign in and manage the business. Only owners see this page."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader title="Add a team member" />
          <CardBody>
            <TeamForm />
          </CardBody>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader title="Members" />
          <Table>
            <THead>
              <TR>
                <TH>Name</TH>
                <TH>Email</TH>
                <TH>Role</TH>
                <TH>Joined</TH>
              </TR>
            </THead>
            <tbody>
              {rows.map((u) => (
                <TR key={u.id}>
                  <TD className="font-medium">
                    {u.name}
                    {u.id === current.id && (
                      <span className="ml-2 text-xs text-muted">(you)</span>
                    )}
                  </TD>
                  <TD className="text-muted">{u.email}</TD>
                  <TD>
                    <Badge tone={u.role === "owner" ? "accent" : "neutral"}>
                      {u.role}
                    </Badge>
                  </TD>
                  <TD className="text-muted">{formatDate(u.createdAt)}</TD>
                </TR>
              ))}
            </tbody>
          </Table>
        </Card>
      </div>
    </div>
  );
}
