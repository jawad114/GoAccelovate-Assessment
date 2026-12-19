"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { CircleAlertIcon, Loader2Icon, SaveIcon, SendIcon } from "lucide-react";
import { SurveyStatus } from "@/generated/prisma/enums";
import { publishSurveyAction, saveSurveyDraftAction } from "@/app/admin/(portal)/surveys/actions";
import { SurveyActionsMenu } from "@/components/admin/survey-actions-menu";
import { SurveyStatusBadge } from "@/components/admin/survey-status-badge";
import { FieldListEditor } from "@/components/survey-builder/field-list-editor";
import { SurveyPreview } from "@/components/survey-builder/survey-preview";
import { SurveyTextEditor } from "@/components/survey-builder/survey-text-editor";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { SurveyForBuilder } from "@/lib/admin/survey-admin-query";
import { findDraftIssues, type SurveyDraft } from "@/lib/survey/builder";

export function SurveyBuilder({ survey }: { survey: SurveyForBuilder }) {
  const router = useRouter();
  const [draft, setDraft] = useState<SurveyDraft>(survey.draft);
  const [dirty, setDirty] = useState(false);
  const [showIssues, setShowIssues] = useState(false);
  const [isPending, startTransition] = useTransition();
  const isPublished = survey.status === SurveyStatus.PUBLISHED;

  const issues = findDraftIssues(draft);
  const issueKeys = new Set(issues.flatMap((issue) => (issue.fieldKey ? [issue.fieldKey] : [])));

  // Warn before leaving the page with unsaved edits.
  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  const change = (next: SurveyDraft) => {
    setDraft(next);
    setDirty(true);
  };

  const save = async () => {
    if (issues.length > 0) {
      setShowIssues(true);
      toast.error("Fix the problems listed above before saving.");
      return false;
    }
    const result = await saveSurveyDraftAction(survey.id, draft);
    if (!result.ok) {
      toast.error(result.error);
      return false;
    }
    setDirty(false);
    setShowIssues(false);
    return true;
  };

  const onSave = () =>
    startTransition(async () => {
      if (await save()) {
        toast.success("Draft saved. Publish to update the live form.");
        router.refresh();
      }
    });

  const onPublish = () =>
    startTransition(async () => {
      if (dirty && !(await save())) return;
      const result = await publishSurveyAction(survey.id);
      if (result.ok) toast.success(result.message);
      else toast.error(result.error);
      router.refresh();
    });

  const editor = (
    <div className="flex flex-col gap-8">
      <section aria-labelledby="texts-heading" className="flex flex-col gap-4">
        <h2 id="texts-heading" className="font-heading text-lg font-semibold">
          Survey details
        </h2>
        <SurveyTextEditor texts={draft} onChange={(patch) => change({ ...draft, ...patch })} />
      </section>
      <section aria-labelledby="fields-heading" className="flex flex-col gap-4">
        <div className="flex flex-col gap-1">
          <h2 id="fields-heading" className="font-heading text-lg font-semibold">
            Fields
          </h2>
          <p className="text-sm text-muted-foreground">
            Open a field to edit it. Use “Show on the home page card as” to choose which answers
            become the card title, category badges, address and image.
          </p>
        </div>
        <FieldListEditor
          fields={draft.fields}
          issueKeys={showIssues ? issueKeys : new Set()}
          onChange={(fields) => change({ ...draft, fields })}
        />
      </section>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="sticky top-16 z-20 -mx-[clamp(1rem,3vw,2rem)] flex flex-wrap items-center justify-between gap-3 border-b bg-background/95 px-[clamp(1rem,3vw,2rem)] py-3 backdrop-blur">
        <div className="flex min-w-0 flex-col gap-1">
          <h1 className="truncate font-heading text-xl font-semibold">
            {draft.title || "Untitled survey"}
          </h1>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <SurveyStatusBadge
              status={survey.status}
              hasUnpublishedChanges={survey.hasUnpublishedChanges || dirty}
            />
            <span>
              {survey.latestVersion ? `Live version ${survey.latestVersion}` : "Never published"} ·{" "}
              {survey.responseCount} responses
            </span>
            {dirty ? <span className="font-medium text-foreground">Unsaved changes</span> : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={onSave} disabled={isPending || !dirty}>
            {isPending ? (
              <Loader2Icon aria-hidden="true" className="animate-spin" />
            ) : (
              <SaveIcon aria-hidden="true" />
            )}
            Save draft
          </Button>
          <Button
            onClick={onPublish}
            disabled={isPending || (!dirty && !survey.hasUnpublishedChanges && isPublished)}
          >
            <SendIcon aria-hidden="true" />
            {isPublished ? "Publish changes" : "Publish"}
          </Button>
          <SurveyActionsMenu
            id={survey.id}
            title={draft.title}
            isPublished={isPublished}
            canEdit
            onBuilderPage
          />
        </div>
      </div>

      {showIssues && issues.length > 0 ? (
        <Alert variant="destructive" role="alert">
          <CircleAlertIcon aria-hidden="true" />
          <AlertTitle>
            {issues.length === 1 ? "1 problem needs" : `${issues.length} problems need`} fixing
          </AlertTitle>
          <AlertDescription>
            <ul className="list-disc pl-5">
              {issues.map((issue, index) => (
                <li key={`${issue.fieldKey ?? "survey"}-${index}`}>{issue.message}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      ) : null}

      {/* Side by side on wide screens, tabs below that. */}
      <div className="hidden gap-6 xl:grid xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {editor}
        <div className="sticky top-36 max-h-[calc(100dvh-10rem)] overflow-y-auto">
          <SurveyPreview draft={draft} />
        </div>
      </div>
      <Tabs defaultValue="edit" className="xl:hidden">
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="edit" className="min-h-11 flex-1 sm:flex-none">
            Edit
          </TabsTrigger>
          <TabsTrigger value="preview" className="min-h-11 flex-1 sm:flex-none">
            Preview
          </TabsTrigger>
        </TabsList>
        <TabsContent value="edit" className="pt-4">
          {editor}
        </TabsContent>
        <TabsContent value="preview" className="pt-4">
          <SurveyPreview draft={draft} />
        </TabsContent>
      </Tabs>
    </div>
  );
}
