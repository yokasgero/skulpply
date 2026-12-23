import ProfileSettings from "@/components/auth/ProfileSettings";

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-deep-navy">Settings &amp; Payments</h2>
        <p className="mt-1 text-muted-foreground">
          Manage your account details and preferences. Payment checkout is not
          enabled, so no course unlock or payment is represented as complete.
        </p>
      </div>

      <ProfileSettings />

      <section className="rounded-xl border border-amber/30 bg-amber/10 p-6">
        <h3 className="font-semibold text-deep-navy">Course matching payment</h3>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">
          DGateway checkout is not configured. Your course matches will remain
          locked until a verified payment flow is available.
        </p>
      </section>
    </div>
  );
}
