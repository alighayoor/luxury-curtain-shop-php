import { useState, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Glass } from "glisse";
import { useAccountStore } from "../stores/account-store";
import { useUiStore } from "../stores/ui-store";
import { strings } from "../strings";

export default function LoginRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const login = useAccountStore((state) => state.login);
  const showToast = useUiStore((state) => state.showToast);
  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await login({ identifier, password });
      showToast(strings.success, "success");
      navigate(searchParams.get("next") ?? "/account", { replace: true });
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : strings.unexpectedError);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <Glass variant="regular" className="auth-card" style={{ borderRadius: 28, padding: 32 }}>
        <p className="eyebrow">{strings.account}</p>
        <h1>{strings.loginTitle}</h1>
        <p>{strings.loginIntro}</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="login-identifier">{strings.identifier}</label>
            <input id="login-identifier" value={identifier} onChange={(event) => setIdentifier(event.target.value)} autoComplete="username" required />
          </div>
          <div className="form-field">
            <label htmlFor="login-password">{strings.password}</label>
            <input id="login-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          </div>
          <label className="admin-toggle">
            <input type="checkbox" defaultChecked />
            <span>{strings.rememberMe}</span>
          </label>
          {error && <div className="notice notice--error" role="alert">{error}</div>}
          <Button variant="filled" size="lg" type="submit" loading={submitting}>{strings.login}</Button>
        </form>
        <div className="auth-links">
          <span>{strings.noAccount}</span>
          <Link to={`/register?next=${encodeURIComponent(searchParams.get("next") ?? "/account")}`}>{strings.createAccount}</Link>
        </div>
      </Glass>
    </div>
  );
}
