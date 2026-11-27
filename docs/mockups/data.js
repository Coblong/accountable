// Shared fictional sample data for the three mockups. "Today" is 27 Nov 2026.

const STAGES = [
  { key: "new", name: "New", prob: 10, open: true },
  { key: "qualified", name: "Qualified", prob: 25, open: true },
  { key: "proposal", name: "Proposal", prob: 50, open: true },
  { key: "negotiation", name: "Negotiation", prob: 75, open: true },
  { key: "won", name: "Won", prob: 100, open: false },
  { key: "lost", name: "Lost", prob: 0, open: false },
];

const DEALS = [
  { stage: "new", name: "MVP build", who: "Fernwood Health", value: 18000, close: "12 Jan" },
  { stage: "new", name: "Fractional CTO retainer", who: "Priya Nair", value: 24000, close: "20 Feb" },
  { stage: "new", name: "Prototype sprint", who: "Kiln Analytics", value: 6500, close: "15 Dec" },
  { stage: "new", name: "Technical due diligence", who: "Halyard Capital", value: 8000, close: "9 Jan" },
  { stage: "new", name: "MVP build", who: "Tomasz Wren", value: 22000, close: "" },
  { stage: "qualified", name: "Platform rebuild", who: "Brightmoor Logistics", value: 48000, close: "30 Jan" },
  { stage: "qualified", name: "Fractional CTO retainer", who: "Loop Ledger", value: 30000, close: "18 Dec" },
  { stage: "qualified", name: "Prototype sprint", who: "Saltmarsh Climate", value: 7500, close: "21 Nov", late: true },
  { stage: "qualified", name: "Mobile MVP", who: "Okapi Learn", value: 26000, close: "5 Feb" },
  { stage: "proposal", name: "MVP build", who: "Tidewater Pay", value: 35000, close: "10 Dec" },
  { stage: "proposal", name: "Fractional CTO retainer", who: "Marrow Bio", value: 36000, close: "14 Nov", late: true },
  { stage: "proposal", name: "Data pipeline build", who: "Gridline Energy", value: 28000, close: "22 Dec" },
  { stage: "proposal", name: "AI feature sprint", who: "Pennant Retail", value: 12000, close: "8 Jan" },
  { stage: "negotiation", name: "Fractional CTO retainer", who: "Harbour & Finch", value: 42000, close: "4 Dec" },
  { stage: "negotiation", name: "MVP build", who: "Quillstone", value: 27500, close: "19 Nov", late: true },
  { stage: "negotiation", name: "Marketplace MVP", who: "Stallholder", value: 31000, close: "16 Dec" },
  { stage: "won", name: "MVP build", who: "Lumen Labs", value: 24000, close: "6 Nov" },
  { stage: "won", name: "Fractional CTO retainer", who: "Orbit Health", value: 36000, close: "21 Oct" },
  { stage: "won", name: "Prototype sprint", who: "Kestrel AI", value: 9000, close: "14 Oct" },
  { stage: "won", name: "Technical due diligence", who: "Halyard Capital", value: 6000, close: "2 Oct" },
  { stage: "lost", name: "MVP build", who: "Driftwood Games", value: 20000, close: "11 Nov" },
  { stage: "lost", name: "Platform rebuild", who: "Copperleaf", value: 45000, close: "30 Sep" },
  { stage: "lost", name: "Prototype sprint", who: "Ada Mensah", value: 5000, close: "12 Aug" },
];
DEALS.forEach((d) => { d.prob = STAGES.find((s) => s.key === d.stage).prob; });

// Last 12 months, Dec 2025 to Nov 2026.
const MONTHS = [
  { m: "Dec", revenue: 18000, won: 1, lost: 0 },
  { m: "Jan", revenue: 12000, won: 1, lost: 1 },
  { m: "Feb", revenue: 24000, won: 2, lost: 0 },
  { m: "Mar", revenue: 9000, won: 1, lost: 1 },
  { m: "Apr", revenue: 30000, won: 2, lost: 0 },
  { m: "May", revenue: 22000, won: 1, lost: 1 },
  { m: "Jun", revenue: 15000, won: 1, lost: 1 },
  { m: "Jul", revenue: 36000, won: 2, lost: 0 },
  { m: "Aug", revenue: 28000, won: 2, lost: 1 },
  { m: "Sep", revenue: 19000, won: 1, lost: 1 },
  { m: "Oct", revenue: 51000, won: 3, lost: 0 },
  { m: "Nov", revenue: 24000, won: 1, lost: 1 },
];

const FOLLOWUPS = [
  { text: "Send revised proposal", rec: "Fractional CTO retainer · Marrow Bio", date: "20 Nov", overdue: true },
  { text: "Chase the signed statement of work", rec: "MVP build · Quillstone", date: "24 Nov", overdue: true },
  { text: "Call back about budget", rec: "Sam Okoro · Saltmarsh Climate", date: "25 Nov", overdue: true },
  { text: "Intro call with their CFO", rec: "Fractional CTO retainer · Harbour & Finch", date: "28 Nov" },
  { text: "Share the prototype demo", rec: "Prototype sprint · Kiln Analytics", date: "1 Dec" },
  { text: "Check in after their board meeting", rec: "Priya Nair", date: "2 Dec" },
  { text: "Send two case studies", rec: "Mobile MVP · Okapi Learn", date: "3 Dec" },
];

const RECENT = [
  { kind: "stage", text: "Moved from Proposal to Negotiation", rec: "Marketplace MVP · Stallholder", date: "Today", stage: "negotiation" },
  { kind: "call", text: "Discovery call. Wants a launch by March", rec: "Ellie Hart · Fernwood Health", date: "Today" },
  { kind: "email", text: "Sent the proposal for £35,000", rec: "MVP build · Tidewater Pay", date: "Yesterday" },
  { kind: "note", text: "Founder is raising a seed round in January", rec: "Priya Nair", date: "Yesterday" },
  { kind: "stage", text: "Moved from Negotiation to Lost", rec: "MVP build · Driftwood Games", date: "11 Nov", stage: "lost" },
  { kind: "stage", text: "Moved from Negotiation to Won", rec: "MVP build · Lumen Labs", date: "6 Nov", stage: "won" },
];

// Helpers
const gbp = (n) => "£" + n.toLocaleString("en-GB");
const gbpK = (n) => (n >= 1000 ? "£" + (Math.round(n / 100) / 10).toString().replace(/\.0$/, "") + "k" : gbp(n));
const dealsAt = (key) => DEALS.filter((d) => d.stage === key);
const sum = (arr, f) => arr.reduce((a, x) => a + f(x), 0);
const stageTotals = (key) => {
  const ds = dealsAt(key);
  return { count: ds.length, value: sum(ds, (d) => d.value), expected: sum(ds, (d) => (d.value * d.prob) / 100) };
};
const openDeals = DEALS.filter((d) => STAGES.find((s) => s.key === d.stage).open);
const OPEN = {
  count: openDeals.length,
  value: sum(openDeals, (d) => d.value),
  expected: sum(openDeals, (d) => (d.value * d.prob) / 100),
};
// Funnel: value at this stage or later, Won counted, Lost left out.
const FUNNEL = STAGES.filter((s) => s.key !== "lost").map((s, i, arr) => {
  const later = arr.slice(i).map((x) => x.key);
  const ds = DEALS.filter((d) => later.includes(d.stage));
  return { ...s, value: sum(ds, (d) => d.value), count: ds.length };
});

const ICONS = {
  note: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 3H6a1 1 0 0 0-1 1v16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
  call: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
  email: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="4" width="20" height="16" rx="1"/><path d="m22 6-10 7L2 6"/></svg>',
  stage: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  plus: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M12 5v14M5 12h14"/></svg>',
  search: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  dash: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9"/><rect x="14" y="3" width="7" height="5"/><rect x="14" y="12" width="7" height="9"/><rect x="3" y="16" width="7" height="5"/></svg>',
  pipe: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="5" height="18"/><rect x="10" y="3" width="5" height="12"/><rect x="17" y="3" width="4" height="8"/></svg>',
  deals: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>',
  contacts: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><circle cx="9" cy="7" r="4"/><path d="M2 21v-2a4 4 0 0 1 4-4h6a4 4 0 0 1 4 4v2M16 3.1a4 4 0 0 1 0 7.8M22 21v-2a4 4 0 0 0-3-3.9"/></svg>',
  orgs: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2"><rect x="4" y="2" width="16" height="20"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/></svg>',
};

const NAV = [
  ["Dashboard", "dash"],
  ["Pipeline", "pipe"],
  ["Deals", "deals"],
  ["Contacts", "contacts"],
  ["Organisations", "orgs"],
];
const navHtml = (active, cls = "") =>
  NAV.map(([label, icon]) => `<a class="${cls} ${label === active ? "active" : ""}">${ICONS[icon]}<span>${label}</span></a>`).join("");

// Simple SVG line chart. opts: w, h, stroke, fill, axis, grid, dot
function lineChart(values, labels, o) {
  const { w, h, pad = { l: 48, r: 16, t: 16, b: 28 } } = o;
  const max = Math.ceil(Math.max(...values) / 10000) * 10000;
  const iw = w - pad.l - pad.r, ih = h - pad.t - pad.b;
  const x = (i) => pad.l + (iw * i) / (values.length - 1);
  const y = (v) => pad.t + ih - (ih * v) / max;
  let g = "";
  for (let t = 0; t <= max; t += max / 4) {
    g += `<line x1="${pad.l}" x2="${w - pad.r}" y1="${y(t)}" y2="${y(t)}" stroke="${o.grid}" stroke-width="1"/>`;
    g += `<text x="${pad.l - 8}" y="${y(t) + 4}" text-anchor="end" fill="${o.axis}" font-family="Agdasima" font-size="14">${gbpK(t)}</text>`;
  }
  labels.forEach((l, i) => {
    g += `<text x="${x(i)}" y="${h - 6}" text-anchor="middle" fill="${o.axis}" font-family="Poppins" font-size="11">${l}</text>`;
  });
  const pts = values.map((v, i) => `${x(i)},${y(v)}`).join(" ");
  const area = `${pad.l},${y(0)} ${pts} ${x(values.length - 1)},${y(0)}`;
  const dots = values
    .map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === values.length - 1 ? 6 : 4}" fill="${o.dot}" stroke="${o.dotStroke || o.stroke}" stroke-width="2"/>`)
    .join("");
  return `<svg viewBox="0 0 ${w} ${h}" width="100%" height="${h}">${g}${o.fill ? `<polygon points="${area}" fill="${o.fill}"/>` : ""}<polyline points="${pts}" fill="none" stroke="${o.stroke}" stroke-width="${o.width || 3}" stroke-linejoin="round"/>${dots}</svg>`;
}
