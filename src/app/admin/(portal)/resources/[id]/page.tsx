import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, InboxIcon, MapPinOffIcon } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AnswerSections } from "@/components/admin/answer-sections";
import { DeleteResourceButton } from "@/components/admin/delete-resource-button";
import { ResourceActiveSwitch } from "@/components/admin/resource-active-switch";
import { ResourceEditForm } from "@/components/admin/resource-edit-form";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { getResourceForEdit } from "@/lib/admin/resource-query";
import { buildDetailSections } from "@/lib/directory/detail-sections";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";

export const metadata: Metadata = { title: "Edit resource" };

export default async function ResourceEditPage({ params }: PageProps<"/admin/resources/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const resource = await getResourceForEdit(id);
  if (!resource) notFound();
  const canEdit = can(admin.role, "manageContent");

  return (
    <>
      <Button asChild variant="ghost" className="self-start">
        <Link href="/admin/resources">
          <ArrowLeftIcon aria-hidden="true" />
          All resources
        </Link>
      </Button>
      <AdminPageHeader
        title={resource.name}
        description={`Submitted with "${resource.definition.title}". Edits use the questions from that version.`}
        actions={
          <>
            <ResourceActiveSwitch
              id={resource.id}
              name={resource.name}
              isActive={resource.isActive}
              disabled={!canEdit}
              showLabel
            />
            {resource.responseId ? (
              <Button asChild variant="outline">
                <Link href={`/admin/responses/${resource.responseId}`}>
                  <InboxIcon aria-hidden="true" />
                  Original response
                </Link>
              </Button>
            ) : null}
            {canEdit ? (
              <DeleteResourceButton
                id={resource.id}
                name={resource.name}
                redirectTo="/admin/resources"
              />
            ) : null}
          </>
        }
      />
      {resource.located ? null : (
        <Alert>
          <MapPinOffIcon aria-hidden="true" />
          <AlertTitle>This address could not be located</AlertTitle>
          <AlertDescription>
            The resource is listed but has no distance. Correct the address and save to try again.
          </AlertDescription>
        </Alert>
      )}
      <div className="w-full max-w-3xl">
        {canEdit ? (
          <ResourceEditForm
            resourceId={resource.id}
            definition={resource.definition}
            initialAnswers={resource.answers}
          />
        ) : (
          <AnswerSections sections={buildDetailSections(resource.definition, resource.answers)} />
        )}
      </div>
    </>
  );
}
