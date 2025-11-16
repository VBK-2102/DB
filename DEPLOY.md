# Deploy notes for DocsenderB

This project uses `canvas` (node-canvas) for steganographic image generation. Node-canvas requires native libraries on the deployment host (libcairo, libjpeg, pango, etc.). Modern CI/deploy environments sometimes do not have these libraries by default.

To avoid errors like `invalid ELF header` or `ERR_DLOPEN_FAILED`, you can choose one of the following options:

1. Use the pure-JS fallback (recommended)
- The server now uses `jimp` if `canvas` is not available. This avoids native dependencies.
- Steps: Just `npm ci` and `npm start` on the host; no extra system packages are required.

2. Install system packages on the host (if you prefer `canvas` native build)
- Add an apt step in your deploy/build pipeline (for Debian/Ubuntu based hosts) before `npm ci`:

```bash
apt-get update; apt-get install -y libcairo2-dev libjpeg-dev libpango1.0-dev libgif-dev build-essential pkg-config
npm ci
```

- Use a Dockerfile that includes the necessary libraries.

3. Rebuild `canvas` on the host
- Some hosts require you to rebuild native modules on install: add `postinstall` script in `package.json`:

```json
"postinstall": "npm rebuild canvas --build-from-source || true"
```

This repository adds the `postinstall` script which tries a best-effort rebuild. However, system libraries must still be present for `canvas` to build successfully.

4. Remove platform-native artifacts from commits
- Ensure `node_modules/` is not committed and remove any cached `canvas.node` from git history if present.
- Add `.gitignore` to ignore `node_modules/` and `.env` (done).

Security note: rotate sensitive secrets if `.env` with keys was committed. Use environment variables in your host (Vercel/Render) instead of committing `.env` files.
