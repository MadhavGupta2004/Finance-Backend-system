import http from "http";
import { createApp } from "../src/app.js";

function doReq(port, method, path, { headers = {}, body } = {}) {
  return new Promise((resolve, reject) => {
    const data = body != null ? JSON.stringify(body) : null;
    const req = http.request(
      {
        hostname: "127.0.0.1",
        port,
        path,
        method,
        headers: {
          ...headers,
          ...(data ? { "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) } : {}),
        },
      },
      (res) => {
        let raw = "";
        res.on("data", (c) => (raw += c));
        res.on("end", () => {
          let parsed = raw;
          try {
            parsed = raw ? JSON.parse(raw) : null;
          } catch {
            /* keep text */
          }
          resolve({ status: res.statusCode, body: parsed });
        });
      }
    );
    req.on("error", reject);
    if (data) req.write(data);
    req.end();
  });
}

const app = createApp();
const server = http.createServer(app);

server.listen(0, async () => {
  const port = server.address().port;

  try {
    let x = await doReq(port, "POST", "/auth/login", {
      body: { email: "admin@zorvyn.demo", password: "Admin123!" },
    });
    if (x.status !== 200) throw new Error("admin login: " + JSON.stringify(x));
    const token = x.body.access_token;
    const h = { Authorization: `Bearer ${token}` };

    x = await doReq(port, "GET", "/dashboard/overview", { headers: h });
    if (x.status !== 200) throw new Error("overview: " + JSON.stringify(x));

    x = await doReq(port, "GET", "/records?page=1&page_size=5", { headers: h });
    if (x.status !== 200) throw new Error("records: " + JSON.stringify(x));

    x = await doReq(port, "POST", "/auth/login", {
      body: { email: "viewer@zorvyn.demo", password: "Viewer123!" },
    });
    const vt = x.body.access_token;
    const vh = { Authorization: `Bearer ${vt}` };

    x = await doReq(port, "GET", "/records", { headers: vh });
    if (x.status !== 403) throw new Error("viewer records expected 403: " + JSON.stringify(x));

    x = await doReq(port, "GET", "/dashboard/insights", { headers: vh });
    if (x.status !== 403) throw new Error("viewer insights expected 403: " + JSON.stringify(x));

    console.log("smoke ok");
  } catch (e) {
    console.error(e);
    process.exitCode = 1;
  } finally {
    server.close();
  }
});
