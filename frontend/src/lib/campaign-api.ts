import { ApiError } from "./api-error";
import { apiUrl, useDemoApi } from "./runtime-config";
import {
  getSaleCampaigns,
  listActiveSaleCampaigns,
  removeSaleCampaign,
  saveSaleCampaign,
} from "./campaign-storage";
import { strings } from "../strings";
import type { SaleCampaign, SaleCampaignInput } from "../types/campaign";


function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isCampaign(value: unknown): value is SaleCampaign {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.title === "string" &&
    typeof value.discount_type === "string" &&
    typeof value.discount_value === "number" &&
    Array.isArray(value.product_ids) &&
    typeof value.starts_at === "string" &&
    typeof value.ends_at === "string"
  );
}

function adminHeaders(): Headers {
  const headers = new Headers({ Accept: "application/json" });
  const token = import.meta.env.VITE_ADMIN_API_TOKEN;
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

async function requestJson<T>(
  path: string,
  init: RequestInit,
  validator: (value: unknown) => value is T,
): Promise<T> {
  const headers = adminHeaders();
  if (init.body) headers.set("Content-Type", "application/json");
  const response = await fetch(apiUrl(path), { ...init, headers });
  const payload: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const detail = isRecord(payload) && isRecord(payload.detail) ? payload.detail : null;
    throw new ApiError(
      detail && typeof detail.message_fa === "string"
        ? detail.message_fa
        : strings.adminConfigInvalid,
      {
        code:
          detail && typeof detail.code === "string"
            ? detail.code
            : "SALE_CAMPAIGN_REQUEST_FAILED",
        status: response.status,
      },
    );
  }
  if (!validator(payload)) {
    throw new ApiError(strings.adminConfigInvalid, {
      code: "SALE_CAMPAIGN_INVALID_RESPONSE",
      status: 500,
    });
  }
  return payload;
}

function isCampaignList(value: unknown): value is SaleCampaign[] {
  return Array.isArray(value) && value.every(isCampaign);
}

export async function loadSaleCampaigns(): Promise<SaleCampaign[]> {
  if (useDemoApi) return getSaleCampaigns();
  return requestJson(
    "/api/admin/campaigns",
    { method: "GET" },
    isCampaignList,
  );
}

export async function loadActiveSaleCampaigns(): Promise<SaleCampaign[]> {
  if (useDemoApi) return listActiveSaleCampaigns();
  return requestJson(
    "/api/sale-campaigns",
    { method: "GET" },
    isCampaignList,
  );
}

export async function saveSaleCampaignRemote(
  input: SaleCampaignInput,
  id?: string,
): Promise<SaleCampaign> {
  if (useDemoApi) return saveSaleCampaign(input, id);
  return requestJson(
    id ? `/api/admin/campaigns/${encodeURIComponent(id)}` : "/api/admin/campaigns",
    {
      method: id ? "PUT" : "POST",
      body: JSON.stringify(input),
    },
    isCampaign,
  );
}

export async function removeSaleCampaignRemote(id: string): Promise<void> {
  if (useDemoApi) {
    removeSaleCampaign(id);
    return;
  }
  await requestJson(
    `/api/admin/campaigns/${encodeURIComponent(id)}`,
    { method: "DELETE" },
    (value): value is { status: string } =>
      isRecord(value) && typeof value.status === "string",
  );
}
