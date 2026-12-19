import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardListIcon, PlusIcon } from "lucide-react";
import { createSurveyAction } from "@/app/admin/(portal)/surveys/actions";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { SurveyActionsMenu } from "@/components/admin/survey-actions-menu";
import { SurveyStatusBadge } from "@/components/admin/survey-status-badge";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { SurveyStatus } from "@/generated/prisma/enums";
import { listSurveys } from "@/lib/admin/survey-admin-query";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { formatDate } from "@/lib/format-date";

export const metadata: Metadata = { title: "Survey builder" };

export default async function SurveysPage() {
  const admin = await requireAdmin();
  const surveys = await listSurveys();
  const canEdit = can(admin.role, "manageContent");

  const newSurveyButton = canEdit ? (
    <form action={createSurveyAction}>
      <Button type="submit">
        <PlusIcon aria-hidden="true" />
        New survey
      </Button>
    </form>
  ) : null;

  return (
    <>
      <AdminPageHeader
        title="Survey builder"
        description="Create and edit the forms practices fill in. Publishing freezes a new version, so older responses keep the questions they answered."
        actions={newSurveyButton}
      />
      {surveys.length === 0 ? (
        <EmptyState
          icon={ClipboardListIcon}
          title="No surveys yet"
          description="Create a survey to start collecting practice information."
          action={newSurveyButton}
        />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
          {surveys.map((survey) => (
            <li key={survey.id} className="flex flex-col gap-3 rounded-xl border p-4">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 flex-col gap-1">
                  <h2 className="font-heading text-lg font-semibold break-words">
                    <Link
                      href={`/admin/surveys/${survey.id}`}
                      className="underline-offset-4 hover:underline"
                    >
                      {survey.title}
                    </Link>
                  </h2>
                  <SurveyStatusBadge
                    status={survey.status}
                    hasUnpublishedChanges={survey.hasUnpublishedChanges}
                  />
                </div>
                <SurveyActionsMenu
                  id={survey.id}
                  title={survey.title}
                  isPublished={survey.status === SurveyStatus.PUBLISHED}
                  canEdit={canEdit}
                />
              </div>
              <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4 md:grid-cols-2 xl:grid-cols-4">
                <div>
                  <dt className="text-muted-foreground">Fields</dt>
                  <dd className="font-medium">{survey.fieldCount}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Version</dt>
                  <dd className="font-medium">{survey.latestVersion ?? "None"}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Responses</dt>
                  <dd className="font-medium">{survey.responseCount}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Pending</dt>
                  <dd className="font-medium">
                    {survey.pendingCount > 0 ? (
                      <Link
                        href="/admin/responses?status=PENDING"
                        className="-my-3 inline-flex min-h-11 min-w-11 items-center text-primary underline-offset-4 hover:underline"
                      >
                        {survey.pendingCount}
                      </Link>
                    ) : (
                      0
                    )}
                  </dd>
                </div>
              </dl>
              <p className="mt-auto text-xs text-muted-foreground">
                Updated {formatDate(survey.updatedAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
