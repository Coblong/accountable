"""Request shapes and field rules. Pounds become pence in the frontend; the API takes value_pence."""

from datetime import date
from typing import Annotated, Literal
from urllib.parse import urlparse

from email_validator import EmailNotValidError, validate_email
from pydantic import AfterValidator, BaseModel, BeforeValidator, ConfigDict

Stage = Literal["new", "qualified", "proposal", "negotiation", "won", "lost"]
Status = Literal["lead", "qualified", "customer"]
UserKind = Literal["note", "call", "email"]


def _trim(value):
    return value.strip() if isinstance(value, str) else value


def _blank_to_none(value):
    if isinstance(value, str):
        value = value.strip()
        return value or None
    return value


def _required_text(max_len: int, what: str):
    def check(value: str) -> str:
        if not value:
            raise ValueError(f"Enter {what}")
        if len(value) > max_len:
            raise ValueError(f"Use {max_len:,} characters or fewer")
        return value

    return Annotated[str, BeforeValidator(_trim), AfterValidator(check)]


def _optional_text(max_len: int):
    def check(value: str | None) -> str | None:
        if value is not None and len(value) > max_len:
            raise ValueError(f"Use {max_len:,} characters or fewer")
        return value

    return Annotated[str | None, BeforeValidator(_blank_to_none), AfterValidator(check)]


def _check_website(value: str | None) -> str | None:
    if value is None:
        return None
    if "://" not in value:
        value = "https://" + value
    parsed = urlparse(value)
    host = parsed.hostname or ""
    if (
        parsed.scheme not in ("http", "https")
        or " " in value
        or not host
        or ("." not in host and host != "localhost")
        or len(value) > 500
    ):
        raise ValueError("Enter a web address such as https://example.com")
    return value


def _check_email(value: str | None) -> str | None:
    if value is None:
        return None
    try:
        return validate_email(value, check_deliverability=False).normalized
    except EmailNotValidError:
        raise ValueError("Enter an email address such as name@example.com") from None


def _not_negative(value: int) -> int:
    if value < 0:
        raise ValueError("Can't be less than £0")
    return value


def _percentage(value: int) -> int:
    if not 0 <= value <= 100:
        raise ValueError("Use a number from 0 to 100")
    return value


Name = _required_text(200, "a name")
Description = _required_text(5000, "a description")
Website = Annotated[str | None, BeforeValidator(_blank_to_none), AfterValidator(_check_website)]
Email = Annotated[str | None, BeforeValidator(_blank_to_none), AfterValidator(_check_email)]
Pence = Annotated[int, AfterValidator(_not_negative)]
Probability = Annotated[int, AfterValidator(_percentage)]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid")


# Organisations


class OrganizationCreate(Strict):
    name: Name
    website: Website = None
    industry: _optional_text(100) = None
    notes: _optional_text(5000) = None


class OrganizationUpdate(Strict):
    name: Name = None  # type: ignore[assignment]  # Null is refused; leaving it out keeps it.
    website: Website = None
    industry: _optional_text(100) = None
    notes: _optional_text(5000) = None


# Contacts


class ContactCreate(Strict):
    name: Name
    email: Email = None
    phone: _optional_text(50) = None
    job_title: _optional_text(100) = None
    organization_id: int | None = None
    status: Status = "lead"


class ContactUpdate(Strict):
    name: Name = None  # type: ignore[assignment]
    email: Email = None
    phone: _optional_text(50) = None
    job_title: _optional_text(100) = None
    organization_id: int | None = None
    status: Status = None  # type: ignore[assignment]


# Deals


class DealCreate(Strict):
    name: Name
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = "new"
    value_pence: Pence
    probability: Probability | None = None
    close_date: date | None = None


class DealUpdate(Strict):
    name: Name = None  # type: ignore[assignment]
    organization_id: int | None = None
    contact_id: int | None = None
    stage: Stage = None  # type: ignore[assignment]
    value_pence: Pence = None  # type: ignore[assignment]
    probability: Probability = None  # type: ignore[assignment]
    close_date: date | None = None


class DealMove(Strict):
    stage: Stage
    index: Annotated[int, AfterValidator(lambda v: max(v, 0))]


# Activities


class ActivityCreate(Strict):
    kind: UserKind
    contact_id: int | None = None
    deal_id: int | None = None
    description: Description
    occurred_on: date | None = None
    follow_up_on: date | None = None
    follow_up_done: bool = False


class ActivityUpdate(Strict):
    """ACT-3: the links to a contact and deal can't be changed, so they aren't here."""

    kind: UserKind = None  # type: ignore[assignment]
    description: Description = None  # type: ignore[assignment]
    occurred_on: date = None  # type: ignore[assignment]
    follow_up_on: date | None = None
    follow_up_done: bool = None  # type: ignore[assignment]


def changes(model: BaseModel) -> dict:
    """Only the fields the request included (never default values)."""
    return {name: getattr(model, name) for name in model.model_fields_set}


NOT_NULL = {"name", "status", "stage", "value_pence", "probability", "kind", "description", "occurred_on", "follow_up_done"}


def null_errors(data: dict) -> dict[str, str]:
    """Required fields sent as null in an update."""
    return {field: "This is required" for field, value in data.items() if field in NOT_NULL and value is None}
