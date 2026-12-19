import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftIcon, ExternalLinkIcon } from "lucide-react";
import { ResponseStatus } from "@/generated/prisma/enums";
import { AdminPageHeader } from "@/components/admin/admin-page-header";
import { AnswerSections } from "@/components/admin/answer-sections";
import { ResponseStatusBadge } from "@/components/admin/response-status-badge";
import { ReviewActions } from "@/components/admin/review-actions";
import { Button } from "@/components/ui/button";
import { getResponseDetail } from "@/lib/admin/response-query";
import { can } from "@/lib/auth/permissions";
import { requireAdmin } from "@/lib/auth/session";
import { formatDateTime } from "@/lib/format-date";
import { resourceImageUrl } from "@/lib/images";

export const metadata: Metadata = { title: "Response" };

export default async function ResponseDetailPage({ params }: PageProps<"/admin/responses/[id]">) {
  const admin = await requireAdmin();
  const { id } = await params;
  const response = await getResponseDetail(id);
  if (!response) notFound();

  const canReview = can(admin.role, "manageContent");

  return (
    <>
      <Button asChild variant="ghost" className="self-start">
        <Link href="/admin/responses">
          <ArrowLeftIcon aria-hidden="true" />
          All responses
        </Link>
      </Button>
      <AdminPageHeader
        title={response.name}
        description={response.address || "No address given"}
        actions={
          canReview ? (
            <ReviewActions
              responseId={response.id}
              canApprove={response.status !== ResponseStatus.APPROVED}
              canReject={response.status === ResponseStatus.PENDING}
            />
          ) : null
        }
      />
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <AnswerSections sections={response.sections} />
        <aside className="flex flex-col gap-4 xl:order-last">
          <section
            className="flex flex-col gap-3 rounded-xl border p-4"
            aria-labelledby="review-heading"
          >
            <h2 id="review-heading" className="font-heading text-lg font-semibold">
              Review
            </h2>
            <dl className="flex flex-col gap-3 text-sm">
              <div>
                <dt className="text-muted-foreground">Status</dt>
                <dd>
                  <ResponseStatusBadge status={response.status} />
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Submitted</dt>
                <dd>{formatDateTime(response.submittedAt)}</dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Survey</dt>
                <dd>
                  {response.surveyTitle} (version {response.version})
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Reviewed</dt>
                <dd>
                  {response.reviewedAt
                    ? `${formatDateTime(response.reviewedAt)} by ${response.reviewedBy ?? "a removed admin"}`
                    : "Not reviewed yet"}
                </dd>
              </div>
              {response.reviewNote ? (
                <div>
                  <dt className="text-muted-foreground">Note</dt>
                  <dd className="whitespace-pre-line">{response.reviewNote}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-muted-foreground">Terms</dt>
                <dd>Accepted when submitted</dd>
              </div>
            </dl>
            {response.resourceId ? (
              <Button asChild variant="outline">
                <Link href={`/admin/resources/${response.resourceId}`}>
                  <ExternalLinkIcon aria-hidden="true" />
                  Open the live resource
                </Link>
              </Button>
            ) : null}
          </section>
          <section
            className="flex flex-col gap-3 rounded-xl border p-4"
            aria-labelledby="image-heading"
          >
            <h2 id="image-heading" className="font-heading text-lg font-semibold">
              Image
            </h2>
            {response.imagePath ? (
              <Image
                src={resourceImageUrl(response.imagePath)}
                alt={`Image uploaded for ${response.name}`}
                width={640}
                height={400}
                unoptimized
                className="h-auto w-full rounded-lg border object-cover"
              />
            ) : (
              <p className="text-sm text-muted-foreground">No image was uploaded.</p>
            )}
          </section>
        </aside>
      </div>
    </>
  );
}
