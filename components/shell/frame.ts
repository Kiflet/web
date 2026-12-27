export interface Page {
  // What the API calls it.
  name: string;
  label: string;
  // The same where there is little room, under a phone's tab.
  short?: string;
  href: string;
  // Where else its pages are, when not all are under its address.
  also?: string;
  // How many things there need someone.
  count?: number;
}

export interface Notice {
  name: "standing" | "email" | "simulated";
  tone: "late" | "bad" | "info";
  strong?: string;
  words: string;
  link?: { label: string; href: string };
  // Not worth saying on every page.
  only?: "overview";
}

// The frame around every page of the dashboard.
export interface Frame {
  person: { name: string; initials: string; role: string; company?: string };
  home: string;
  // The bar's sections, and those behind Company.
  bar: Page[];
  company: Page[];
  help?: Page;
  // On a phone: the tabs, and what is behind More.
  tabs: Page[];
  more: Page[];
  // They signed in with a password they were given, and choose their own before
  // anything else.
  held?: boolean;
  // Where a search and a new shipment go, for those who have them.
  find?: string;
  book?: string;
  notices: Notice[];
}
