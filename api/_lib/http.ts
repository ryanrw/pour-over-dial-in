export const json = (body: unknown, init: ResponseInit = {}) =>
  Response.json(body, { ...init, headers: { 'cache-control': 'no-store', ...init.headers } })

export const error = (status: number, message: string) => json({ error: message }, { status })

export async function readJson(req: Request): Promise<unknown> {
  try {
    return await req.json()
  } catch {
    return undefined
  }
}

/** Run a handler and turn unexpected failures into a 500 instead of a crash page. */
export function handle(fn: (req: Request) => Promise<Response>) {
  return async (req: Request) => {
    try {
      return await fn(req)
    } catch (e) {
      console.error(e)
      return error(500, 'Server error')
    }
  }
}
