// The pages that are this app's. Every other address is the Go app's, until its
// page has moved here (docs/migration.md, section 8).
const HERE =
  /^\/(?:$|\?|app(?:\?|$)|(?:track|c|login|logout|signup|forgot|reset|verify-email|app\/(?:platform|account|help|reports|audit|alerts|billing|settings|drivers|team|vehicles|shipments)|platform|dev)(?:[/?]|$))/;

export const isHere = (address: string) => HERE.test(address);
