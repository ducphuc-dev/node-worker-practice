## Exercise: Handling Heavy CPU Tasks in a Node.js API

### Context

This project contains a small Node.js API that exposes:

- A **lightweight** health endpoint.
- A **very heavy** CPU‑bound endpoint that does a lot of numerical work and uses a lot of memory before returning a response.

In the current implementation, the heavy endpoint is executed directly in the main Node.js process, so when you call it, the server can become slow and other requests may be delayed.

Here is the example logs in console that you can see the `/health` API have to wait the `/heavy-computation` to be completed, but it shouldn't (See the `How to Run the Starter Code and Baseline Test` below section to know how to run the test )

```js
=== Summary ===
HEAVY /heavy-computation: 8031ms total (includes waiting + processing)
HEALTH /health #1: 8025ms total (includes waiting + processing)
HEALTH /health #2: 8024ms total (includes waiting + processing)
HEALTH /health #3: 8025ms total (includes waiting + processing)
HEALTH /health #4: 8025ms total (includes waiting + processing)
HEALTH /health #5: 8025ms total (includes waiting + processing)
```

> Your goal is to **keep the external API the same**, but **improve how the heavy work is executed**, so that the server stays responsive even under load.

---

### Existing API

The server exposes the following endpoints:

- **`GET /health`**
  - Returns a simple status object to check if the server is alive.
  - Should always respond very quickly.

- **`GET /heavy-computation`**
  - Runs a heavy numerical computation on large arrays.
  - Takes a long time and uses a lot of memory.
  - Currently runs **synchronously on the main thread**, blocking the event loop until it finishes.

---

### Your Tasks

1. **Preserve behavior**
   - Keep the same endpoint paths, HTTP methods, and query parameters.
   - The returned result (checksum, duration, etc.) should be logically equivalent to the original implementation (small numeric differences due to floating‑point math are acceptable).
   - Do not replace the heavy work with fake delays like `setTimeout` without real computation.

2. **Improve responsiveness**
   - When several clients call `/heavy-computation` at the same time:
     - The server should still accept and process the heavy tasks.
     - The `/health` endpoint and other lightweight requests should remain responsive.
   - Reduce the “blocked server” feeling as much as possible.

3. **Do not change the public API**
   - Keep:
     - `GET /health`

---

### Evaluation Criteria

- **Correctness**
  - API returns valid JSON responses, does not crash, and avoids obvious memory leaks.

- **Performance under load**
  - Under multiple concurrent `/heavy-computation` requests:
    - The server remains responsive.
    - `/health` still responds very quickly.

- **Architecture & design**
  - Clear separation between networking code and computation code.
  - Code structure that can be easily extended for new heavy tasks.

- **Code quality**
  - Good naming, consistent style.
  - Proper error handling (invalid input, internal errors, timeouts if implemented).

---

### How to Run the Starter Code and Baseline Test

1. **Install dependencies**

```bash
npm install express
```

2. **Start the baseline server (current implementation)**

```bash
node server.js
```

3. **Run the blocking test script in another terminal**
   In another terminal:

```bash
node test.js
```

The script will:

- Send one heavy request to `/heavy-computation`.
- At the same time, send several light requests to `/health`.
- Log how long each request takes **including waiting time**.

With the current implementation, you should observe that the `/health` requests complete only after (or almost after) the heavy request finishes, showing that the heavy endpoint is blocking the rest of the server.

---

### What You Should Deliver

- A refactored implementation that:
  - Keeps the HTTP API contract unchanged.
  - Preserves the heavy computation behavior and result.
  - Makes the server remain responsive even under heavy load (the `test.js` script should show that `/health` returns quickly even when heavy requests are running).
- Your solution should live under a `solutions/` folder, with:
  - Clear separation between HTTP layer and heavy computation logic.
  - Code structured so it is easy to change how heavy tasks are scheduled or executed.
- A short explanation (in comments or a separate note) describing:
  - How you structured the heavy task handling.
  - How your approach avoids blocking the main server.
  - The result after you solve the problem. Example:
    ```js
    === Summary ===
    HEAVY /heavy-computation: 8042ms total (includes waiting + processing)
    HEALTH /health #1: 8ms total (includes waiting + processing)
    HEALTH /health #2: 10ms total (includes waiting + processing)
    HEALTH /health #3: 9ms total (includes waiting + processing)
    HEALTH /health #4: 11ms total (includes waiting + processing)
    HEALTH /health #5: 11ms total (includes waiting + processing)
    ```
