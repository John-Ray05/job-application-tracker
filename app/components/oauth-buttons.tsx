import { FcGoogle } from "react-icons/fc";
import { SiGithub } from "react-icons/si";
import { Button } from "./ui";
import { loginWithOAuth } from "@/lib/auth-actions";

type OAuthButtonsProps = {
  googleEnabled: boolean;
  githubEnabled: boolean;
  callbackUrl?: string;
};

export function OAuthButtons({
  googleEnabled,
  githubEnabled,
  callbackUrl = "/dashboard",
}: OAuthButtonsProps) {
  if (!googleEnabled && !githubEnabled) {
    return null;
  }

  return (
    <div className="space-y-3">
      <div className="relative flex items-center py-1">
        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
        <span className="mx-3 shrink-0 text-xs font-medium text-zinc-500 dark:text-zinc-400">
          Or continue with
        </span>
        <div className="flex-grow border-t border-zinc-200 dark:border-zinc-800" />
      </div>

      <div className={googleEnabled && githubEnabled ? "grid grid-cols-2 gap-2.5" : ""}>
        {googleEnabled && (
          <form action={loginWithOAuth}>
            <input type="hidden" name="provider" value="google" />
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <Button type="submit" className="w-full">
              <FcGoogle size={18} aria-hidden /> Google
            </Button>
          </form>
        )}

        {githubEnabled && (
          <form action={loginWithOAuth}>
            <input type="hidden" name="provider" value="github" />
            <input type="hidden" name="callbackUrl" value={callbackUrl} />
            <Button type="submit" className="w-full">
              <SiGithub size={18} aria-hidden /> GitHub
            </Button>
          </form>
        )}
      </div>
    </div>
  );
}
