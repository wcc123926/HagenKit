"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Undo2 } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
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
import { SaveStatusIndicator, type SaveStatus } from "@/components/settings/save-status-indicator";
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

interface WorkspaceTabProps {
  workspace: WorkspaceWithRole;
}

export function WorkspaceTab({ workspace }: WorkspaceTabProps) {
  const router = useRouter();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const { setFormDirty } = useSettingsFormDirtyContext();

  const [originalValues] = useState({
    name: workspace.name,
    slug: workspace.slug,
  });

  const form = useForm<WorkspaceFormInput>({
    resolver: zodResolver(workspaceFormSchema),
    defaultValues: originalValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const isDirty = form.formState.isDirty;
  const isValid = form.formState.isValid;
  const currentSlug = form.watch("slug");

  useEffect(() => {
    setFormDirty("workspace", isDirty);
    return () => setFormDirty("workspace", false);
  }, [isDirty, setFormDirty]);

  const handleReset = useCallback(() => {
    form.reset(originalValues);
    toast.info("Changes discarded");
  }, [form, originalValues]);

  const handleSuccess = useCallback((data: WorkspaceFormInput) => {
    setSaveStatus("success");
    form.reset(data);
    toast.success("Workspace updated");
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
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  const isSubmitting = saveStatus === "saving";
  const canSave = isDirty && isValid && !isSubmitting;
  const slugChanged = currentSlug !== originalValues.slug;

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Workspace Settings</CardTitle>
          <CardDescription>
            Manage your workspace name and URL identifier
          </CardDescription>
        </div>
        <SaveStatusIndicator status={saveStatus} />
      </CardHeader>
      <CardContent>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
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
                {...form.register("name")}
              />
              <FieldDescription>
                The name of your workspace as it appears to members.
              </FieldDescription>
              {form.formState.errors.name && (
                <FieldError errors={[form.formState.errors.name]} />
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
              </div>
              <FieldDescription>
                URL-friendly identifier for your workspace. Only lowercase letters,
                numbers, and hyphens allowed.
              </FieldDescription>
              {form.formState.errors.slug && (
                <FieldError errors={[form.formState.errors.slug]} />
              )}
            </Field>

            {slugChanged && !form.formState.errors.slug && (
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
                disabled={!canSave}
                aria-disabled={!canSave}
              >
                {isSubmitting && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
                )}
                {isSubmitting ? "Saving…" : "Save Changes"}
              </Button>

              {isDirty && (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={handleReset}
                  disabled={isSubmitting}
                  aria-disabled={isSubmitting}
                >
                  <Undo2 className="mr-2 h-4 w-4" aria-hidden="true" />
                  Discard
                </Button>
              )}
            </div>
          </FieldGroup>
        </form>
      </CardContent>
    </Card>
  );
}
