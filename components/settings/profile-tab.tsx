"use client";

import { useState, useEffect, useCallback } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, Undo2 } from "lucide-react";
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
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { updateUserProfile } from "@/app/actions/user-settings";
import {
  updateProfileSchema,
  type UpdateProfileInput,
} from "@/lib/validations/user-settings";
import { SaveStatusIndicator, type SaveStatus } from "@/components/settings/save-status-indicator";
import { useSettingsFormDirtyContext } from "./settings-form-dirty-context";

interface ProfileTabProps {
  user: {
    name: string | null;
    email: string;
    phone: string | null;
    image: string | null;
  };
}

const getInitials = (name: string | null, email: string) => {
  if (name) {
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  }
  return email[0].toUpperCase();
};

export function ProfileTab({ user }: ProfileTabProps) {
  const router = useRouter();
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle");
  const { setFormDirty } = useSettingsFormDirtyContext();

  const [defaultValues] = useState({
    name: user.name || "",
    phone: user.phone || "",
  });

  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues,
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const isDirty = form.formState.isDirty;
  const isValid = form.formState.isValid;

  useEffect(() => {
    setFormDirty("profile", isDirty);
    return () => setFormDirty("profile", false);
  }, [isDirty, setFormDirty]);

  const handleReset = useCallback(() => {
    form.reset(defaultValues);
    toast.info("Changes discarded");
  }, [form, defaultValues]);

  const handleSuccess = useCallback((data: UpdateProfileInput) => {
    setSaveStatus("success");
    form.reset(data);
    toast.success("Profile updated");
    router.refresh();
  }, [form, router]);

  const handleError = useCallback((errorMessage: string) => {
    setSaveStatus("error");
    toast.error(errorMessage);
  }, []);

  async function onSubmit(data: UpdateProfileInput) {
    setSaveStatus("saving");

    try {
      const result = await updateUserProfile(data);

      if (result.success) {
        handleSuccess(data);
      } else {
        handleError(result.error || "Failed to update profile");
      }
    } catch (error) {
      handleError("An unexpected error occurred");
      console.error("Error updating profile:", error);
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

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle>Profile Settings</CardTitle>
          <CardDescription>
            Update your personal information and profile details
          </CardDescription>
        </div>
        <SaveStatusIndicator status={saveStatus} />
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="flex items-center gap-4">
          <Avatar className="h-20 w-20">
            <AvatarImage src={user.image || undefined} alt={user.name || "User"} />
            <AvatarFallback className="text-lg">
              {getInitials(user.name, user.email)}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="text-sm font-medium">Profile Picture</p>
            <p className="text-sm text-muted-foreground">
              Your avatar is provided by your Google account
            </p>
          </div>
        </div>

        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          <FieldGroup>
            <Field>
              <FieldLabel htmlFor="profile-name">
                Name <span className="text-destructive">*</span>
              </FieldLabel>
              <Input
                id="profile-name"
                type="text"
                placeholder="Enter your name…"
                disabled={isSubmitting}
                autoComplete="name"
                {...form.register("name")}
              />
              <FieldDescription>
                This is your public display name.
              </FieldDescription>
              {form.formState.errors.name && (
                <FieldError errors={[form.formState.errors.name]} />
              )}
            </Field>

            <Field>
              <FieldLabel htmlFor="profile-email">Email</FieldLabel>
              <Input
                id="profile-email"
                type="email"
                value={user.email}
                disabled
                className="bg-muted"
                autoComplete="email"
              />
              <FieldDescription>
                Your email address cannot be changed.
              </FieldDescription>
            </Field>

            <Field>
              <FieldLabel htmlFor="profile-phone">Phone Number</FieldLabel>
              <Input
                id="profile-phone"
                type="tel"
                placeholder="Enter your phone number…"
                disabled={isSubmitting}
                autoComplete="tel"
                inputMode="tel"
                {...form.register("phone")}
              />
              <FieldDescription>
                Your phone number for contact purposes (optional).
              </FieldDescription>
              {form.formState.errors.phone && (
                <FieldError errors={[form.formState.errors.phone]} />
              )}
            </Field>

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
