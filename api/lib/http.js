export function sendJson(res, status, payload) {
  res.status(status).setHeader('Content-Type', 'application/json; charset=utf-8');
  res.send(JSON.stringify(payload));
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }

  if (typeof req.body === 'string' && req.body.length > 0) {
    return JSON.parse(req.body);
  }

  const chunks = [];

  for await (const chunk of req) {
    chunks.push(chunk);
  }

  if (!chunks.length) {
    return {};
  }

  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export function methodNotAllowed(res, allowedMethods) {
  res.setHeader('Allow', allowedMethods.join(', '));
  sendJson(res, 405, { error: 'Method not allowed.' });
}

export function badRequest(res, error) {
  sendJson(res, 400, { error });
}

export function unauthorized(res, error = 'Unauthorized.') {
  sendJson(res, 401, { error });
}

export function serviceUnavailable(res) {
  sendJson(res, 503, {
    error: 'Redis is not configured. Set KV_REST_API_URL and KV_REST_API_TOKEN on Vercel.',
  });
}
