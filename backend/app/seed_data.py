"""The fixed lists behind the sample data. Every name is fictional."""

# (name, industry, website, notes)
ORGANIZATIONS = [
    ("Fernwood Health", "Health", "fernwood-health.io", "GP booking app for rural practices. Seed funded."),
    ("Kiln Analytics", "Data", "kilnanalytics.io", "Two founders, both ex-consultants. Want a prototype for investors."),
    ("Halyard Capital", "Investment", "halyardcap.io", "Early-stage fund. Sends us diligence work on their portfolio."),
    ("Brightmoor Logistics", "Logistics", "brightmoor-logistics.io", "Same-day courier network across the North West."),
    ("Loop Ledger", "Fintech", "loopledger.io", "Bookkeeping for freelancers. Pre-seed."),
    ("Saltmarsh Climate", "Climate", "saltmarsh-climate.io", "Carbon reporting for small manufacturers."),
    ("Okapi Learn", "Edtech", "okapilearn.io", "Revision app for GCSE students."),
    ("Tidewater Pay", "Fintech", "tidewaterpay.io", "Payments for marinas and boatyards. Customer since spring."),
    ("Marrow Bio", "Health", "marrowbio.io", "Lab software for small biotech teams."),
    ("Gridline Energy", "Climate", "gridline-energy.io", "Home battery scheduling."),
    ("Harbour & Finch", "Legal tech", "harbourfinch.io", "Contract review for small firms."),
    ("Quillstone", "Edtech", "quillstone.io", "Writing feedback tool for universities."),
    ("Stallholder", "Marketplaces", "stallholder.io", "Marketplace for street food traders."),
    ("Lumen Labs", "AI", "lumenlabs.io", "Document search for housing associations. Repeat customer."),
    ("Orbit Health", "Health", "orbithealth.io", "Physio exercise tracking. On a GrooveOn retainer."),
]

# (name, organisation or None, job title, status)
CONTACTS = [
    ("Ellie Hart", "Fernwood Health", "CEO", "customer"),
    ("Marcus Bell", "Fernwood Health", "CTO", "qualified"),
    ("Tom Hughes", "Fernwood Health", "Head of engineering", "lead"),
    ("Jonah Price", "Kiln Analytics", "Co-founder", "qualified"),
    ("Freya Lund", "Kiln Analytics", "Head of product", "lead"),
    ("Sam Whitlock", "Halyard Capital", "Partner", "customer"),
    ("Nadia Rahman", "Halyard Capital", "Associate", "lead"),
    ("Owen Carter", "Brightmoor Logistics", "COO", "qualified"),
    ("Leah Brooks", "Brightmoor Logistics", "Operations lead", "lead"),
    ("Rhys Morgan", "Loop Ledger", "Co-founder", "qualified"),
    ("Imogen Clarke", "Loop Ledger", "CFO", "lead"),
    ("Sam Okoro", "Saltmarsh Climate", "Founder", "lead"),
    ("Hannah Ives", "Saltmarsh Climate", "Product manager", "lead"),
    ("Grace Adeyemi", "Okapi Learn", "CEO", "qualified"),
    ("Theo Marsh", "Okapi Learn", "Engineering lead", "lead"),
    ("Daniel Shaw", "Tidewater Pay", "CTO", "customer"),
    ("Ruby Fenn", "Tidewater Pay", "Founder", "qualified"),
    ("Sophie Lane", "Tidewater Pay", "Product manager", "customer"),
    ("Isla Kerr", "Marrow Bio", "Co-founder", "customer"),
    ("Arjun Mehta", "Marrow Bio", "Head of data", "qualified"),
    ("Callum Reid", "Gridline Energy", "CEO", "qualified"),
    ("Zara Hussain", "Gridline Energy", "Product lead", "lead"),
    ("Olivia Grant", "Harbour & Finch", "Managing director", "customer"),
    ("Ben Doyle", "Harbour & Finch", "Finance director", "customer"),
    ("Lucy Palmer", "Quillstone", "Founder", "customer"),
    ("Kofi Asante", "Quillstone", "CTO", "qualified"),
    ("Maya Collins", "Stallholder", "Co-founder", "qualified"),
    ("Josh Taylor", "Stallholder", "Growth lead", "lead"),
    ("Ethan Wright", "Lumen Labs", "CEO", "customer"),
    ("Chloe Evans", "Lumen Labs", "CTO", "customer"),
    ("Noah Fletcher", "Orbit Health", "Founder", "customer"),
    ("Amira Said", "Orbit Health", "Clinical lead", "lead"),
    # Founders with no company yet
    ("Priya Nair", None, "Founder", "qualified"),
    ("Tomasz Wren", None, "Founder", "lead"),
    ("Ada Mensah", None, "Founder", "lead"),
    ("Leo Fischer", None, "Founder", "qualified"),
    ("Megan Walsh", None, "Founder", "lead"),
    ("Ravi Kapoor", None, "Founder", "customer"),
    ("Elena Petrova", None, "Founder", "lead"),
    ("Jamie Doherty", None, "Founder", "qualified"),
]

# Close dates:
#   ("days", n): n days from today (negative is in the past)
#   ("month", k, day): that day k months before this month (never after today in this month)
#   None: no close date
# (name, organisation, contact, stage, value in pounds, close)
DEALS = [
    ("MVP build", "Fernwood Health", "Marcus Bell", "new", 18_000, ("days", 46)),
    ("Fractional CTO retainer", None, "Priya Nair", "new", 24_000, ("days", 85)),
    ("Prototype sprint", "Kiln Analytics", "Jonah Price", "new", 6_500, ("days", 18)),
    ("MVP build", None, "Tomasz Wren", "new", 22_000, None),
    ("Platform rebuild", "Brightmoor Logistics", "Owen Carter", "qualified", 48_000, ("days", 64)),
    ("Fractional CTO retainer", "Loop Ledger", "Rhys Morgan", "qualified", 30_000, ("days", 21)),
    ("Prototype sprint", "Saltmarsh Climate", "Sam Okoro", "qualified", 7_500, ("days", -6)),
    ("Mobile MVP", "Okapi Learn", "Grace Adeyemi", "qualified", 26_000, ("days", 70)),
    ("MVP build", "Tidewater Pay", "Ruby Fenn", "proposal", 35_000, ("days", 13)),
    ("Fractional CTO retainer", "Marrow Bio", "Arjun Mehta", "proposal", 36_000, ("days", -13)),
    ("Data pipeline build", "Gridline Energy", "Callum Reid", "proposal", 28_000, ("days", 25)),
    ("AI feature sprint", None, "Leo Fischer", "proposal", 12_000, ("days", 42)),
    ("Fractional CTO retainer", "Harbour & Finch", "Olivia Grant", "negotiation", 42_000, ("days", 7)),
    ("MVP build", "Quillstone", "Kofi Asante", "negotiation", 27_500, ("days", -8)),
    ("Marketplace MVP", "Stallholder", "Maya Collins", "negotiation", 31_000, ("days", 19)),
    ("Technical due diligence", "Halyard Capital", "Sam Whitlock", "negotiation", 8_000, ("days", 110)),
    ("MVP build", "Lumen Labs", "Ethan Wright", "won", 24_000, ("month", 0, 6)),
    ("Prototype sprint", "Quillstone", "Lucy Palmer", "won", 9_000, ("days", 0)),
    ("Fractional CTO retainer", "Orbit Health", "Noah Fletcher", "won", 36_000, ("month", 1, 21)),
    ("Technical due diligence", "Halyard Capital", "Sam Whitlock", "won", 6_000, ("month", 2, 2)),
    ("Platform rebuild", "Tidewater Pay", "Daniel Shaw", "won", 45_000, ("month", 3, 14)),
    ("MVP build", None, "Ravi Kapoor", "won", 19_000, ("month", 4, 9)),
    ("Fractional CTO retainer", "Marrow Bio", "Isla Kerr", "won", 30_000, ("month", 5, 24)),
    ("Prototype sprint", "Fernwood Health", "Ellie Hart", "won", 5_500, ("month", 6, 3)),
    ("MVP build", "Harbour & Finch", "Ben Doyle", "won", 28_000, ("month", 7, 17)),
    ("Technical due diligence", "Gridline Energy", "Zara Hussain", "won", 7_000, ("month", 9, 5)),
    ("AI feature sprint", "Lumen Labs", "Chloe Evans", "won", 14_000, ("month", 11, 11)),
    ("MVP build", "Stallholder", "Josh Taylor", "lost", 20_000, ("month", 0, 3)),
    ("Platform rebuild", "Brightmoor Logistics", "Leah Brooks", "lost", 45_000, ("month", 2, 28)),
    ("Prototype sprint", None, "Ada Mensah", "lost", 5_000, ("month", 3, 12)),
]

# Follow-ups, each on a deal (by its index in DEALS) or a contact (by name).
# (description, kind, ("deal", index) or ("contact", name), follow-up in days from today, done)
FOLLOW_UPS = [
    # Overdue
    ("Send revised proposal", "email", ("deal", 9), -7, False),
    ("Chase the signed statement of work", "email", ("deal", 13), -3, False),
    ("Call back about budget", "call", ("contact", "Sam Okoro"), -2, False),
    ("Send the pricing breakdown", "email", ("deal", 5), -1, False),
    ("Book the technical review", "call", ("contact", "Leah Brooks"), -9, False),
    # Next 7 days
    ("Agree the start date", "call", ("deal", 14), 0, False),
    ("Intro call with their CFO", "call", ("deal", 12), 1, False),
    ("Follow up on the proposal", "email", ("deal", 8), 2, False),
    ("Share the prototype demo", "email", ("deal", 2), 4, False),
    ("Check in after their board meeting", "call", ("contact", "Priya Nair"), 5, False),
    ("Send two case studies", "email", ("deal", 7), 6, False),
    # Later
    ("Ask about phase two", "call", ("contact", "Ethan Wright"), 15, False),
    ("Quarterly review of the retainer", "call", ("deal", 18), 24, False),
    ("Check how the seed round went", "call", ("contact", "Megan Walsh"), 40, False),
    # Done
    ("Send the welcome pack", "email", ("contact", "Ethan Wright"), -20, True),
    ("Confirm the kick-off date", "call", ("deal", 17), -10, True),
    ("Send the invoice", "email", ("contact", "Daniel Shaw"), -30, True),
    ("Share the meeting notes", "email", ("contact", "Grace Adeyemi"), -4, True),
]

NOTES = [
    "Founder is raising a seed round in January",
    "Wants to launch before the summer",
    "Budget signed off by the board",
    "Prefers a fixed price over day rates",
    "Team of three engineers, all contractors",
    "Met at the founders' breakfast",
    "Their current agency missed two deadlines",
    "Needs to show a working demo to investors",
    "Hiring a first engineer in the new year",
    "Happy with the last sprint, wants more",
]

CALLS = [
    "Discovery call. Wants a launch by March",
    "Talked through scope and timeline",
    "Walked through the proposal line by line",
    "Check-in call. All on track",
    "Talked through the retainer terms",
    "Intro call with the co-founder",
    "Call about the data migration",
    "Went through the risks in the current codebase",
]

EMAILS = [
    "Sent the proposal",
    "Sent two case studies",
    "Shared the prototype link",
    "Followed up on the statement of work",
    "Sent the invoice",
    "Sent a summary of the call",
    "Shared the technical review",
    "Sent the timeline for phase one",
]

TOTAL_ACTIVITIES = 120
