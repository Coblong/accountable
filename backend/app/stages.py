"""Deal stages, contact statuses and activity kinds. The only place these live (STG-1)."""

STAGES = [
    {"key": "new", "label": "New", "probability": 10, "open": True},
    {"key": "qualified", "label": "Qualified", "probability": 25, "open": True},
    {"key": "proposal", "label": "Proposal", "probability": 50, "open": True},
    {"key": "negotiation", "label": "Negotiation", "probability": 75, "open": True},
    {"key": "won", "label": "Won", "probability": 100, "open": False},
    {"key": "lost", "label": "Lost", "probability": 0, "open": False},
]

STAGE_KEYS = [s["key"] for s in STAGES]
STAGE_LABELS = {s["key"]: s["label"] for s in STAGES}
USUAL_PROBABILITY = {s["key"]: s["probability"] for s in STAGES}
OPEN_STAGES = [s["key"] for s in STAGES if s["open"]]
CLOSED_STAGES = [s["key"] for s in STAGES if not s["open"]]

CONTACT_STATUSES = [
    {"key": "lead", "label": "Lead"},
    {"key": "qualified", "label": "Qualified"},
    {"key": "customer", "label": "Customer"},
]
STATUS_KEYS = [s["key"] for s in CONTACT_STATUSES]

ACTIVITY_KINDS = [
    {"key": "note", "label": "Note"},
    {"key": "call", "label": "Call"},
    {"key": "email", "label": "Email"},
    {"key": "stage_change", "label": "Stage change"},
]
KIND_KEYS = [k["key"] for k in ACTIVITY_KINDS]
USER_KINDS = ["note", "call", "email"]
