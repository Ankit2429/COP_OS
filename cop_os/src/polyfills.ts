/* eslint-disable @typescript-eslint/no-explicit-any -- intentional global polyfill assignments */
// Polyfill Node.js globals for browser dependencies
// This must be imported FIRST before any other imports that use Node.js APIs
import { Buffer } from 'buffer';

// Immediately set Buffer on all global objects synchronously
// This must happen before any other code runs
(function setupNodePolyfills() {
  const buffer = Buffer;

  // Set Buffer on all global namespaces (globalThis works in both browser and Node)
  if (typeof globalThis !== 'undefined') {
    (globalThis as any).Buffer = buffer;
  }

  if (typeof window !== 'undefined') {
    (window as any).Buffer = buffer;
  }

  if (typeof self !== 'undefined') {
    (self as any).Buffer = buffer;
  }
})();

// Export for use in modules
export { Buffer };
export default Buffer;
