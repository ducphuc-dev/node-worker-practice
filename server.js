// server.js
// Express server with a very heavy CPU + memory bound endpoint.
// This file is intentionally written in a naive, blocking style
// so you can refactor it to handle heavy work more gracefully.

const express = require("express");

const app = express();
const PORT = process.env.PORT || 3000;

/**
 * Simulate a very heavy, CPU‑intensive and memory‑intensive computation.
 *
 * - Allocates several large Float64Array buffers.
 * - Performs non‑trivial math on each element.
 * - Computes a checksum so the work cannot be optimized away.
 *
 * NOTE:
 * - This function is fully synchronous.
 * - While it is running, the event loop is blocked and the server
 *   cannot handle other requests.
 */
function heavyComputation(iterations = 1500, arraySize = 200000) {
  const MAX_BUFFERS_IN_MEMORY = 100; // simple guard to avoid unbounded memory growth

  const buffers = [];
  let checksum = 0;

  for (let i = 0; i < iterations; i++) {
    const arr = new Float64Array(arraySize);

    for (let j = 0; j < arraySize; j++) {
      const v = Math.sin(j) * Math.cos(j / 3) * Math.sqrt(j + 1);
      arr[j] = v;
      checksum += v;
    }

    buffers.push(arr);

    if (buffers.length > MAX_BUFFERS_IN_MEMORY) {
      buffers.shift();
    }
  }

  // Extra pass over the data to increase CPU work and avoid dead code elimination
  for (const buf of buffers) {
    for (let k = 0; k < buf.length; k++) {
      checksum += buf[k] / (k + 1);
    }
  }

  return {
    checksum,
    buffersCount: buffers.length,
  };
}

// Simple health check endpoint.
// This should ideally always be very fast and unaffected by heavy work.
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

app.get("/heavy-computation", (req, res) => {
  const start = Date.now();
  const memBefore = process.memoryUsage();

  const iterations = Number(req.query.iterations) || 1500;
  const arraySize = Number(req.query.arraySize) || 200000;

  if (!Number.isFinite(iterations) || !Number.isFinite(arraySize)) {
    return res.status(400).json({
      error: "iterations and arraySize must be numeric values",
    });
  }

  const result = heavyComputation(iterations, arraySize);

  const durationMs = Date.now() - start;
  const memAfter = process.memoryUsage();

  const rssDeltaMB = (memAfter.rss - memBefore.rss) / 1024 / 1024;
  const heapUsedDeltaMB =
    (memAfter.heapUsed - memBefore.heapUsed) / 1024 / 1024;
  const heapTotalDeltaMB =
    (memAfter.heapTotal - memBefore.heapTotal) / 1024 / 1024;

  const memoryStats = {
    // absolute values after computation
    rssAfterMB: Number((memAfter.rss / 1024 / 1024).toFixed(2)),
    heapUsedAfterMB: Number((memAfter.heapUsed / 1024 / 1024).toFixed(2)),
    heapTotalAfterMB: Number((memAfter.heapTotal / 1024 / 1024).toFixed(2)),
    // non‑negative deltas (GC may free memory so raw deltas can be negative)
    rssDeltaMB: Number(Math.max(rssDeltaMB, 0).toFixed(2)),
    heapUsedDeltaMB: Number(Math.max(heapUsedDeltaMB, 0).toFixed(2)),
    heapTotalDeltaMB: Number(Math.max(heapTotalDeltaMB, 0).toFixed(2)),
  };

  console.log(
    `[heavy-computation] iterations=${iterations}, arraySize=${arraySize}, duration=${durationMs}ms, rssDelta=${memoryStats.rssDeltaMB}MB, heapUsedDelta=${memoryStats.heapUsedDeltaMB}MB`,
  );

  res.json({
    message: "Heavy computation completed",
    iterations,
    arraySize,
    durationMs,
    checksum: result.checksum,
    buffersCount: result.buffersCount,
    memory: memoryStats,
  });
});

app.listen(PORT, () => {
  console.log(`Server is running at http://localhost:${PORT}`);
  console.log("Heavy endpoint: GET /heavy-computation");
  console.log("Health endpoint: GET /health");
});
