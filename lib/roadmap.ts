// Week 17 · V2 roadmap: three next builds, each tied to a pain a real person showed (not a persona). A roadmap, not
// a promise: nothing here is built. Test W17-4 checks every item names its pain and where the evidence lives.
export interface RoadmapItem {
  build: string;
  pain: string;
  what: string;
  evidence: string;
}

export const ROADMAP: RoadmapItem[] = [
  {
    build: "Rules for the stores buyers actually name",
    pain: "The Week 13 Amazon buyer got “everything at risk” because Amazon isn't in the rule table, and said they'd use it “if it gave me more information.”",
    what: "Add the next stores from buyers' own requests (the /rules form already logs store names, nothing else), each with its source and the date it was read.",
    evidence: "docs/w13/USERS_W13.md (session 1)",
  },
  {
    build: "A check inside WhatsApp",
    pain: "In the Week 15 batch, one buyer's data plan only covered WhatsApp and social apps, so opening a link cost him a favor.",
    what: "Send the checkout screenshot to the Before You Pay number and get the pesos at risk back as a text message. Same engine, nothing stored.",
    evidence: "docs/w15/OUTREACH_W15.md (person 2)",
  },
  {
    build: "A headline that says “so far,” and never sounds like a guarantee",
    pain: "One buyer read the rule desk as a promise (“with this I won't keep losing money”), and the Week 13 Zara buyer didn't notice half her cart was missing.",
    what: "When something is unread, the headline says “MX$349 so far · 1 item not counted yet,” and every amount carries one line: this is the risk, not a promise of a return.",
    evidence: "docs/w15/OUTREACH_W15.md (person 1) · docs/w13/USERS_W13.md (session 2)",
  },
];
