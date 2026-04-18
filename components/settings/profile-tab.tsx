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
import {
  SaveStatusIndicator,
  UnsavedChangesBadge,
  type SaveStatus,
} from "@/components/settings/save-status-indicator";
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
  const [savedValues, setSavedValues] = useState({
    name: user.name || "",
    phone: user.phone || "",
  });

  const form = useForm<UpdateProfileInput>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: {
      name: user.name || "",
      phone: user.phone || "",
    },
    mode: "onBlur",
    reValidateMode: "onChange",
  });

  const isDirty = form.formState.isDirty;
  const isValid = form.formState.isValid;

  const { registerDirtyChecker, unregisterDirtyChecker } = useSettingsFormDirtyContext();

  useEffect(() => {
    const checker = () => form.formState.isDirty;
    registerDirtyChecker("profile", checker);
    return () => unregisterDirtyChecker("profile");
  }, [registerDirtyChecker, unregisterDirtyChecker, form.formState.isDirty]);

  const handleReset = useCallback(() => {
    form.reset(savedValues);
    toast.info("Changes discarded");
  }, [form, savedValues]);

  const handleSuccess = useCallback((data: UpdateProfileInput) => {
    setSaveStatus("success");
    setSavedValues({
      name: data.name || "",
      phone: data.phone || "",
    });
    form.reset(data);
    toast.success("Profile updated successfully");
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
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [saveStatus]);

  const isSubmitting = saveStatus === "saving";

  return (
    <Card>
      <CardHeader className="flex flex-row items-start justify-between gap-4">
        <div>
          <CardTitle className="flex items-center gap-3">
            Profile Settings
            <UnsavedChangesBadge isDirty={isDirty} />
          </CardTitle>
          <CardDescription>
            Update your personal information and profile details
          </CardDescription>
        </div>
        <SaveStatusIndicator
          status={saveStatus}
          savingText="Saving changes…"
          successText="Changes saved"
          errorText="Failed to save"
        />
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
                aria-describedby={form.formState.errors.name ? "profile-name-error" : "profile-name-description"}
                aria-invalid={!!form.formState.errors.name}
                {...form.register("name")}
              />
              <FieldDescription id="profile-name-description">
                This is your public display name. It can be your real name or a
                pseudonym.
              </FieldDescription>
              {form.formState.errors.name && (
                <FieldError
                  id="profile-name-error"
                  errors={[form.formState.errors.name]}
                />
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
                aria-disabled="true"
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
                aria-describedby={form.formState.errors.phone ? "profile-phone-error" : "profile-phone-description"}
                aria-invalid={!!form.formState.errors.phone}
                {...form.register("phone")}
              />
              <FieldDescription id="profile-phone-description">
                Your phone number for contact purposes (optional).
              </FieldDescription>
              {form.formState.errors.phone && (
                <FieldError
                  id="profile-phone-error"
                  errors={[form.formState.errors.phone]}
                />
              )}
            </Field>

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
      </CardContent>
    </Card>
  );
}
