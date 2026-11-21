// Types for static image imports (`import img from '…/x.webp'`). Next also
// adds this through the generated, gitignored next-env.d.ts, which a fresh
// clone doesn't have until `next dev` / `next build` runs; this keeps
// `npm run typecheck` working without it.
/// <reference types="next/image-types/global" />
