import { routeRequest } from './_lib/routes.js';

function resolveRoutePath(req) {
  const url = new URL(req.url || '/', 'http://localhost');
  const queryPath = url.searchParams.get('__path');
  if (queryPath !== null) {
    const clean = queryPath.replace(/^\/+/, '');
    return clean ? `/${clean}` : '/';
  }

  const stripped = url.pathname.replace(/^\/api/, '');
  return stripped || '/';
}

export default async function handler(req, res) {
  if ((req.method || '').toUpperCase() === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const routePath = resolveRoutePath(req);
  await routeRequest(req, res, routePath);
}
