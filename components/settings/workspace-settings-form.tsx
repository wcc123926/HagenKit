"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Undo2, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Field,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { updateWorkspace } from "@/app/actions/workspace-settings";
import type { WorkspaceWithRole } from "@/types/workspace";
import { z } from "zod";
import {
  SaveStatusIndicator,
  UnsavedChangesBadge,
  type SaveStatus,
} from "@/components/settings/save-status-indicator";
import { useSettingsFormDirtyContext } from "./settings-form-dirty-context";

const workspaceFormSchema = z.object({
  name: z
    .string()
    .min(1, "Workspace name is required")
    .max(100, "Name is too long"),
  slug: z
    .string()
    .min(1, "Slug is required")
    .max(50, "Slug is too long")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens"
    )
    .regex(/^[a-z0-9]/, "Slug must start with a letter or number")
    .regex(/[a-z0-9]$/, "Slug must end with a letter or number"),
});

type WorkspaceFormInput = z.infer<typeof workspaceFormSchema>;

interface WorkspaceSettingsFormProps {
  workspace: WorkspaceWithRole;
}

export function WorkspaceSettingsForm({ workspace }: WorkspaceSettingsFormProps) {
  const router = useRouter();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const [savedValues, setSavedValues] = useState({
    name: workspace.name,
    slug: workspace.slug,
  });

  const form = useForm<WorkspaceFormInput>({
    resolver: zodResolver(workspaceFormSchema),
    defaultValues: {
      name: workspace.name,
      slug: workspace.slug,
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const isDirty = form.formState.isDirty;
  const isValid = form.formState.isValid;
  const currentSlug = form.watch("slug");

  const { registerDirtyChecker, unregisterDirtyChecker } = useSettingsFormDirtyContext();

  useEffect(() => {
    const checker = () => form.formState.isDirty;
    registerDirtyChecker("workspace", checker);
    return () => unregisterDirtyChecker("workspace");
  }, [registerDirtyChecker, unregisterDirtyChecker, form.formState.isDirty]);

  const handleReset = useCallback(() => {
    form.reset(savedValues);
    toast.info("Changes discarded");
  }, [form, savedValues]);

  const handleSuccess = useCallback((data: WorkspaceFormInput) => {
    setSaveStatus("success");
    setSavedValues({
      name: data.name,
      slug: data.slug,
    });
    form.reset(data);
    toast.success("Workspace updated successfully");
    router.refresh();
  }, [form, router]);

  const handleError = useCallback((errorMessage: string) => {
    setSaveStatus("error");
    toast.error(errorMessage);
  }, []);

  async function onSubmit(data: WorkspaceFormInput) {
    setSaveStatus("saving");

    try {
      const result = await updateWorkspace({
        id: workspace.id,
        name: data.name,
        slug: data.slug,
      });

      if (result.success) {
        handleSuccess(data);
      } else {
        handleError(result.error || "Failed to update workspace");
      }
    } catch (error) {
      handleError("An unexpected error occurred");
      console.error("Error updating workspace:", error);
    }
  }

  useEffect(() => {
    if (saveStatus === "success" || saveStatus === "error") {
      const timer = setTimeout(() => {
        setSaveStatus("idle");
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  const isSubmitting = saveStatus === "saving";

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <div className="flex items-start justify-between gap-4 mb-6">
        <UnsavedChangesBadge isDirty={isDirty} />
        <SaveStatusIndicator
          status={saveStatus}
          savingText="Saving changes…"
          successText="Changes saved"
          errorText="Failed to save"
        />
      </div>

      <FieldGroup>
        <Field>
          <FieldLabel htmlFor="workspace-name">
            Workspace Name <span className="text-destructive">*</span>
          </FieldLabel>
          <Input
            id="workspace-name"
            type="text"
            placeholder="Enter workspace name…"
            disabled={isSubmitting}
            autoComplete="organization"
            aria-describedby={form.formState.errors.name ? "workspace-name-error" : "workspace-name-description"}
            aria-invalid={!!form.formState.errors.name}
            {...form.register("name")}
          />
          <FieldDescription id="workspace-name-description">
            The name of your workspace as it appears to members.
          </FieldDescription>
          {form.formState.errors.name && (
            <FieldError
              id="workspace-name-error"
              errors={[form.formState.errors.name]}
            />
          )}
        </Field>

        <Field>
          <FieldLabel htmlFor="workspace-slug">
            Workspace Slug <span className="text-destructive">*</span>
          </FieldLabel>
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground whitespace-nowrap">
              /dashboard/
            </span>
            <Input
              id="workspace-slug"
              type="text"
              placeholder="my-workspace"
              disabled={isSubmitting}
              className="font-mono"
              aria-describedby={form.formState.errors.slug ? "workspace-slug-error" : "workspace-slug-description"}
              aria-invalid={!!form.formState.errors.slug}
              {...form.register("slug", {
                onChange: (e) => {
                  e.target.value = e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, "")
                    .replace(/^-+/, "")
                    .replace(/-+$/, "");
                },
              })}
            />
            {currentSlug && !form.formState.errors.slug && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-10 px-3"
                aria-label={`Visit workspace ${currentSlug}`}
              >
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </Button>
            )}
          </div>
          <FieldDescription id="workspace-slug-description">
            URL-friendly identifier for your workspace. Only lowercase letters,
            numbers, and hyphens allowed.
          </FieldDescription>
          {form.formState.errors.slug && (
            <FieldError
              id="workspace-slug-error"
              errors={[form.formState.errors.slug]}
            />
          )}
        </Field>

        {isDirty && (
          <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 dark:border-amber-800/50 dark:bg-amber-950/30">
            <p className="text-sm text-amber-800 dark:text-amber-300">
              <strong>Heads up:</strong> Changing your workspace slug will update all
              dashboard URLs. Any bookmarks pointing to the old URL will need to be
              updated.
            </p>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button
            type="submit"
            disabled={isSubmitting || !isDirty || !isValid}
            aria-disabled={isSubmitting || !isDirty || !isValid}
          >
            {isSubmitting && (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
            )}
            {isSubmitting ? "Saving…" : "Save Changes"}
          </Button>

          <Button
            type="button"
            variant="secondary"
            onClick={handleReset}
            disabled={isSubmitting || !isDirty}
            aria-disabled={isSubmitting || !isDirty}
          >
            <Undo2 className="mr-2 h-4 w-4" aria-hidden="true" />
            Discard
          </Button>

          {isDirty && isValid && (
            <p className="text-sm text-muted-foreground" aria-live="polite">
              Press Enter or click Save to apply your changes.
            </p>
          )}
        </div>
      </FieldGroup>
    </form>
  );
}
