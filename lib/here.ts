// The pages that are this app's. Every other address is the Go app's, until its
// page has moved here (docs/migration.md, section 8).
const HERE =
  /^\/(?:$|\?|(?:track|c|login|logout|signup|forgot|reset|verify-email|app\/(?:account|help|reports|audit|drivers|team|vehicles|shipments(?=\?|$)|shipments\/new|shipments\/[^/?]+\/edit)|dev)(?:[/?]|$))/;

export const isHere = (address: string) => HERE.test(address);
