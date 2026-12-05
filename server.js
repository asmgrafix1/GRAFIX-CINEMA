
const http = require("node:http");
const fs = require("node:fs");
const path = require("node:path");

const PORT = process.env.PORT || 3000;

const server = http.createServer(async (req, res) => {
    const url = new URL(req.url, `http://${req.headers.host}`);

    res.setHeader("X-Content-Type-Options", "nosniff");

    if (url.pathname.startsWith("/api/")) {
        const token = process.env.TMDB_READ_ACCESS_TOKEN;

        if (!token) {
            res.writeHead(500, {"Content-Type": "application/json"});
            return res.end(JSON.stringify({error: "TMDB token not configured"}));
        }

        let endpoint;

        if (url.pathname === "/api/search") {
            const query = url.searchParams.get("query");
            const type = url.searchParams.get("type") === "tv" ? "tv" : "movie";

            if (!query) {
                res.writeHead(400, {"Content-Type": "application/json"});
                return res.end(JSON.stringify({error: "Search query required"}));
            }

            endpoint = `search/${type}?query=${encodeURIComponent(query)}&include_adult=false`;
        } else if (url.pathname === "/api/trending") {
            const type = ["movie", "tv", "all"].includes(url.searchParams.get("type"))
                ? url.searchParams.get("type") : "all";
            endpoint = `trending/${type}/week`;
        } else {
            res.writeHead(404);
            return res.end("Not found");
        }

        try {
            const response = await fetch(`https://api.themoviedb.org/3/${endpoint}`, {
                headers: {
                    Authorization: `Bearer ${token}`,
                    Accept: "application/json"
                }
            });

            const data = await response.json();

            res.writeHead(response.status, {
                "Content-Type": "application/json"
            });

            return res.end(JSON.stringify(data));
        } catch (error) {
            res.writeHead(502, {"Content-Type": "application/json"});
            return res.end(JSON.stringify({error: "TMDB connection failed"}));
        }
    }

    if (url.pathname === "/" || url.pathname === "/index.html") {
        fs.readFile(path.join(__dirname, "index.html"), (error, content) => {
            if (error) {
                res.writeHead(500);
                return res.end("Website file not found");
            }

            res.writeHead(200, {"Content-Type": "text/html; charset=utf-8"});
            res.end(content);
        });
        return;
    }

    res.writeHead(404);
    res.end("Not found");
});

server.listen(PORT, () => {
    console.log(`GRAFIX CINEMA running on port ${PORT}`);
});
                              
