export function validateOriginMiddleware(req, res, next) {
    if (
        req.headers.origin !== process.env.ALLOWED_ORIGIN &&
        (req.method === "POST" || req.method === "PUT" || req.method === "DELETE" || req.method === "PATCH")
    ) return res.status(403).send("Forbidden");
    next();
}
