export function csrfMiddleware(req, res, next) {
    if (
        req.headers.origin !== process.env.CSRF_ALLOWED_ORIGIN &&
        (req.method === "POST" || req.method === "PUT" || req.method === "DELETE" || req.method === "PATCH")
    ) return res.status(403).send("Forbidden");
    next();
}
