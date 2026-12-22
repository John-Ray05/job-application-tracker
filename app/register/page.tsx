import { AuthCard } from "@/app/components/auth-card";
import { enabledOAuthProviders } from "@/auth";
import { OAuthButtons } from "@/app/components/oauth-buttons";
import { RegisterForm } from "./register-form";

export default function RegisterPage() {
  return (
    <AuthCard title="Create your account" description="Keep your applications and interviews in one place.">
      <div className="space-y-5">
        <RegisterForm />
        <OAuthButtons
          googleEnabled={enabledOAuthProviders.google}
          githubEnabled={enabledOAuthProviders.github}
        />
      </div>
    </AuthCard>
  );
}
