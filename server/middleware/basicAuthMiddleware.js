export default function basicAuthMiddleware(req, res, next) {
    const auth = req.headers.authorization;
    if (auth?.startsWith("Basic ")) {
        const encoded = auth.split(" ")[1];
        const decoded = Buffer.from(encoded, "base64").toString("utf8");
        const [username, password] = decoded.split(":");

        if (
            username === process.env.BASIC_AUTH_USERNAME &&
            password === process.env.BASIC_AUTH_PASSWORD
        ) {
            return next();
        }
    }
    res.setHeader("WWW-Authenticate", 'Basic realm="Job Aggregator"');
    return res.status(401).send("Unauthorized");
}