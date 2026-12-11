import { redirect } from "next/navigation";
import { getViewer } from "@/lib/supabase/server";
import { OneFieldForm } from "@/components/one-field-form";
import { setNewPassword } from "@/app/auth/actions";

export const metadata = { title: "New password · Sign my Singer" };

// Forgot password, step 2: the emailed link signs the person in and lands
// here. Without that, there is nobody to set a password for.
export default async function ResetPasswordPage() {
  const { user } = await getViewer();
  if (!user) redirect("/forgot-password");
  return (
    <main className="mx-auto flex w-full max-w-sm flex-col gap-6 px-4 py-10">
      <h1 className="text-2xl font-bold">Set a new password</h1>
      <OneFieldForm
        action={setNewPassword}
        name="password"
        type="password"
        label="New password"
        hint="At least 8 characters."
        submitLabel="Save new password"
        autoComplete="new-password"
      />
    </main>
  );
}
