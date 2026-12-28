export const config = { runtime: 'edge' };

export default function handler(request: Request): Response {
  const country = request.headers.get('x-vercel-ip-country') ?? '';
  return new Response(JSON.stringify({ country, source: country ? 'vercel-edge' : 'none' }), {
    headers: {
      'content-type': 'application/json',
      'cache-control': 'no-store',
      'access-control-allow-origin': '*',
    },
  });
}
