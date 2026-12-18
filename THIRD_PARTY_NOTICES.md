# Third-party notices

This plugin was developed by 蓝色大肥鱼 for the author's personal use. It is an unofficial community plugin, not affiliated with or endorsed by DeepSeek or the author of dsh-context.

## Adapted from DeepSeek Harness UI primitives

The settings switch, settings row, and missing-plugin dialog adapt styling and accessibility patterns from DeepSeek Harness's `@deepseek-ai/dsh-client-ui-primitives` package (version 0.3.0-rc.4):

- `Switch.tsx` / `Switch.module.css`: switch control semantics and CSS.
- `DeveloperToolsRow.module.css`: General settings row spacing and typography.
- `Modal.tsx` / `Modal.module.css` / `useModalLayer.ts`: overlay layout and focus handling approach.

The original DSH source is licensed under MIT. Copyright (c) 2026 DeepSeek.

The plugin also depends on `@deepseek-ai/schemastery` (version 3.20.1), licensed under MIT. Copyright (c) 2026 DeepSeek.

The MIT License text below applies to those works:

MIT License

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## dsh-context (optional, not bundled)

The optional "Context Insights" entry opens a panel registered by the separately installed `dsh-context` plugin. This repository does not include dsh-context code or assets. dsh-context is licensed under Apache-2.0. Its source is at https://github.com/bowenliang123/dsh-context.
