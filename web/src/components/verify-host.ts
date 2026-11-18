/** Where this deployment verifies documents, as a reader types it: its own host. */
export const verifyHost = () => `${typeof window !== "undefined" ? window.location.host : ""}/verify`;
