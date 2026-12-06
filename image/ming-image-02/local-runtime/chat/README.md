# Ming Studio CHAT

CHAT uses Vercel AI SDK Core and its OpenAI-compatible provider to call the local MLX server at `127.0.0.1:8765/v1` with model ID `Qwen4-35B-A3B-MLX-BF16`. The provider receives the conversation, current composite and numbered layer thumbnails. Its three typed tools route decomposition to Ming and generation or edits to H3 Image. The browser applies successful results to the current workspace.

With Node.js 22 or newer, run `npm ci` in this folder before starting the existing Ming Studio backend on port 8764. Both the local and GitHub Pages frontends use this loopback backend for CHAT. The Mac running the browser needs the model services. Browser jobs and their recent conversations are stored in IndexedDB for the page origin.

[AI SDK OpenAI-compatible provider](https://ai-sdk.dev/providers/openai-compatible-providers) · [AI SDK tool calling](https://ai-sdk.dev/docs/ai-sdk-core/tools-and-tool-calling)
