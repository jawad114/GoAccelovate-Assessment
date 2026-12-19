import { Badge } from "@/components/ui/badge";
import { SurveyStatus } from "@/generated/prisma/enums";

export function SurveyStatusBadge({
  status,
  hasUnpublishedChanges,
}: {
  status: SurveyStatus;
  hasUnpublishedChanges: boolean;
}) {
  return (
    <span className="inline-flex flex-wrap gap-1">
      {status === SurveyStatus.PUBLISHED ? (
        <Badge>Published</Badge>
      ) : (
        <Badge variant="secondary">Not published</Badge>
      )}
      {hasUnpublishedChanges && status === SurveyStatus.PUBLISHED ? (
        <Badge variant="outline">Unpublished changes</Badge>
      ) : null}
    </span>
  );
}
