import { useState, type FormEvent } from "react";
import { Navigate, useNavigate, useSearchParams } from "react-router-dom";
import { Button, Glass } from "glisse";
import { isAdminAuthenticated, loginAdmin } from "../lib/admin-auth";
import { strings } from "../strings";

export default function AdminLoginRoute() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  if (isAdminAuthenticated()) {
    return <Navigate to={searchParams.get("next") ?? "/admin"} replace />;
  }

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!loginAdmin(username, password)) {
      setError(strings.adminAccessDenied);
      return;
    }
    navigate(searchParams.get("next") ?? "/admin", { replace: true });
  };

  return (
    <div className="auth-page admin-auth-page">
      <Glass variant="regular" className="auth-card" style={{ borderRadius: 28, padding: 32 }}>
        <div className="payment-provider-mark" aria-hidden="true">✦</div>
        <p className="eyebrow">{strings.adminPayment}</p>
        <h1>{strings.adminLoginTitle}</h1>
        <p>{strings.adminLoginIntro}</p>
        <form className="auth-form" onSubmit={handleSubmit}>
          <div className="form-field">
            <label htmlFor="admin-username">{strings.adminUsername}</label>
            <input id="admin-username" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" required />
          </div>
          <div className="form-field">
            <label htmlFor="admin-password">{strings.adminPassword}</label>
            <input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" required />
          </div>
          {error && <div className="notice notice--error" role="alert">{error}</div>}
          <Button variant="filled" size="lg" type="submit">{strings.adminLogin}</Button>
        </form>
      </Glass>
    </div>
  );
}
