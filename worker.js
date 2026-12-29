// Serves the static site from ./public. www redirects to the apex, as Vercel did.
const APEX = "isjoebidenalive.com";
const HOSTS = new Set([APEX, `www.${APEX}`]);

// Vercel's plain-text 404 (its trailing request id is per-request and omitted).
const NOT_FOUND = "The page could not be found\n\nNOT_FOUND\n\n";

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    // Vercel sent plain HTTP to HTTPS with 308. Done here because the zone
    // redirect rule does not run ahead of a Worker route on every request.
    if (url.protocol === "http:" && HOSTS.has(url.hostname)) {
      url.protocol = "https:";
      return Response.redirect(url.href, 308);
    }
    if (url.hostname === `www.${APEX}`) {
      return Response.redirect(`https://${APEX}${url.pathname}${url.search}`, 308);
    }
    // html_handling "none" keeps /index.html a 200 like Vercel; serve it at / too.
    const assetRequest = url.pathname === "/" ? new Request(new URL("/index.html", url), request) : request;
    let response = await env.ASSETS.fetch(assetRequest);
    if (response.status === 404) {
      response = new Response(NOT_FOUND, {
        status: 404,
        headers: { "Content-Type": "text/plain; charset=utf-8" },
      });
    }
    if (url.hostname.endsWith(".workers.dev")) {
      response = new Response(response.body, response);
      response.headers.set("X-Robots-Tag", "noindex");
    }
    return response;
  },
};
