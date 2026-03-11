// test.js
// Script Node.js để chứng minh rằng endpoint nặng sẽ chặn (block)
// các request khác khi tất cả chạy trên cùng một luồng.
//
// Cách chạy:
//   1. Đảm bảo server đang chạy: node server.js
//   2. Chạy script này: node test.js

const http = require("http");

const HOST = "localhost";
const PORT = 3000;

function makeRequest(path, label) {
  return new Promise((resolve, reject) => {
    const startedAt = Date.now();

    const options = {
      host: HOST,
      port: PORT,
      path,
      method: "GET",
    };

    const req = http.request(options, (res) => {
      let data = "";

      res.on("data", (chunk) => {
        data += chunk.toString();
      });

      res.on("end", () => {
        const durationMs = Date.now() - startedAt;
        console.log(
          `[${label}] status=${res.statusCode}, duration=${durationMs}ms (includes waiting time)`,
        );
        resolve({
          label,
          statusCode: res.statusCode,
          durationMs,
          body: data,
        });
      });
    });

    req.on("error", (err) => {
      console.error(`[${label}] request error:`, err.message);
      reject(err);
    });

    req.end();
  });
}

async function main() {
  console.log("Starting blocking test against http://localhost:3000 ...");

  const overallStart = Date.now();

  // Gửi 1 request nặng trước
  const heavyPromise = makeRequest(
    "/heavy-computation",
    "HEAVY /heavy-computation",
  );

  // Ngay sau khi request nặng được gửi đi, gửi nhiều request nhẹ /health song song
  const healthRequests = [];
  const healthCount = 5;
  for (let i = 1; i <= healthCount; i++) {
    healthRequests.push(
      makeRequest("/health", `HEALTH /health #${i}`),
    );
  }

  // Chạy tất cả song song để đo thời gian thực tế (bao gồm thời gian chờ bị block)
  const allResults = await Promise.all([heavyPromise, ...healthRequests]);

  const totalDuration = Date.now() - overallStart;

  console.log("\n=== Summary ===");
  allResults.forEach((r) => {
    console.log(
      `${r.label}: ${r.durationMs}ms total (includes waiting + processing)`,
    );
  });
  console.log(`Total wall-clock time for script: ${totalDuration}ms`);

  console.log(
    "\nIf the server is single-threaded and the heavy endpoint blocks the event loop,",
  );
  console.log(
    "you should notice that the /health requests finish only after or close to when the heavy request finishes,",
  );
  console.log(
    "even though they were sent almost at the same time.",
  );
}

main().catch((err) => {
  console.error("Test script failed:", err);
  process.exit(1);
});

