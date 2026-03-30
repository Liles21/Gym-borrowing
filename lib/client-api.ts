export type ApiResult<T> = {
  ok: boolean;
  status: number;
  data: T | null;
  error: string | null;
};

export async function parseApiResponse<T>(response: Response): Promise<ApiResult<T>> {
  const contentType = response.headers.get("content-type") ?? "";

  if (contentType.includes("application/json")) {
    const text = await response.text();
    if (!text) {
      return {
        ok: response.ok,
        status: response.status,
        data: null,
        error: response.ok ? null : `Request failed (${response.status})`,
      };
    }

    try {
      const data = JSON.parse(text) as T & { error?: unknown };
      const error =
        !response.ok && typeof (data as { error?: unknown }).error === "string"
          ? (data as { error?: string }).error ?? `Request failed (${response.status})`
          : null;

      return {
        ok: response.ok,
        status: response.status,
        data,
        error,
      };
    } catch {
      return {
        ok: response.ok,
        status: response.status,
        data: null,
        error: response.ok ? "Invalid server response" : `Request failed (${response.status})`,
      };
    }
  }

  const text = await response.text();
  return {
    ok: response.ok,
    status: response.status,
    data: null,
    error: !response.ok ? text || `Request failed (${response.status})` : null,
  };
}
