import "server-only";

/** Reads a JSON body; an empty or malformed body becomes `{}` so Zod reports it. */
export async function readJson(request: Request): Promise<unknown> {
  try {
    const text = await request.text();
    return text ? JSON.parse(text) : {};
  } catch {
    return {};
  }
}
