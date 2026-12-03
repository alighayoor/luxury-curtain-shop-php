import { useNavigate } from "react-router-dom";
import { Button, Glass } from "glisse";
import { strings } from "../strings";

export default function NotFoundRoute() {
  const navigate = useNavigate();
  return (
    <div className="route-state">
      <Glass variant="regular" style={{ borderRadius: 22, padding: 30 }}>
        <p className="eyebrow">۴۰۴</p>
        <h1>{strings.pageNotFound}</h1>
        <p>{strings.pageNotFoundHint}</p>
        <Button variant="filled" onClick={() => navigate("/store")}>
          {strings.backToStore}
        </Button>
      </Glass>
    </div>
  );
}
