export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public body: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

function getBaseUrl() {
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!base) {
    throw new Error("NEXT_PUBLIC_API_URL is not set");
  }
  return base.replace(/\/+$/, "");
}

function isErrorBodyWithMessage(body: unknown): body is { message: string } {
  return (
    typeof body === "object" &&
    body !== null &&
    "message" in body &&
    typeof (body as { message?: unknown }).message === "string"
  );
}

const UNREACHABLE = "We couldn't reach SnapCos. Check your connection and try again.";

/** What to say when the server didn't explain itself. */
export function messageForStatus(status: number) {
  if (status === 401) return "You've been logged out. Log in and try again.";
  if (status === 413) return "That file is too big. Try a smaller one.";
  if (status === 429) return "That was a lot of tries. Wait a minute, then try again.";
  if (status >= 500) return "Something broke on our side. Try again in a minute.";
  return "That didn't work. Try again.";
}

/** Trying the same thing again may work: nothing got through, or the server had a bad moment. */
export function isTemporary(error: unknown) {
  return !(error instanceof ApiError) || error.status === 0 || error.status === 429 || error.status >= 500;
}

/** The sign-in check answers in words meant for developers. */
const isBareSignInError = (status: number, message: string) =>
  status === 401 && /^(unauthorized|invalid token)$/i.test(message);

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const { headers, ...rest } = options;
  const url = `${getBaseUrl()}${path.startsWith("/") ? path : `/${path}`}`;

  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      credentials: "include", // always send the HttpOnly cookie
      headers: {
        ...(headers || {}),
      },
    });
  } catch (error: unknown) {
    if (error instanceof DOMException && error.name === "AbortError") throw error;
    // Browsers only say "Failed to fetch". Status 0 means the server never answered.
    throw new ApiError(UNREACHABLE, 0, null);
  }

  const contentType = res.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const body = isJson ? await res.json().catch(() => null) : await res.text().catch(() => "");

  if (!res.ok) {
    const said = isErrorBodyWithMessage(body) ? body.message.trim() : "";
    const message = said && !isBareSignInError(res.status, said) ? said : messageForStatus(res.status);
    throw new ApiError(message, res.status, body);
  }

  return body as T;
}


