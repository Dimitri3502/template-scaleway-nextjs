import { AuthShell } from "../../components/auth/auth-shell";
import { AuthSwitchLink } from "../../components/auth/auth-switch-link";
import { SignUpForm } from "../../components/auth/sign-up-form";
import { getTranslations } from "../../i18n";
import { routes } from "../../routes";

export default function SignUpPage() {
  const t = getTranslations();

  return (
    <AuthShell title={t("auth.signUp.title")} intro={t("auth.signUp.intro")}>
      <SignUpForm />
      <AuthSwitchLink
        prompt={t("auth.signUp.hasAccount")}
        label={t("common.signIn")}
        href={routes.signIn}
      />
    </AuthShell>
  );
}
