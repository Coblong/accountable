"""Error responses: 422 is {"errors": {field: message}}, 404 is {"detail": "Not found"}."""

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from starlette.exceptions import HTTPException as StarletteHTTPException

MESSAGES = {
    "missing": "This is required",
    "int_parsing": "Enter a whole number",
    "int_type": "Enter a whole number",
    "int_from_float": "Enter a whole number",
    "date_from_datetime_parsing": "Enter a date",
    "date_parsing": "Enter a date",
    "date_type": "Enter a date",
    "literal_error": "Choose one of the options",
    "extra_forbidden": "This can't be changed here",
    "string_type": "Enter some text",
    "bool_type": "Choose yes or no",
    "bool_parsing": "Choose yes or no",
}


class FieldError(Exception):
    """A check that needs the database, such as an organisation that must exist."""

    def __init__(self, errors: dict[str, str]):
        self.errors = errors


class NotFound(Exception):
    pass


def _message(error: dict) -> str:
    if error["type"] in MESSAGES:
        return MESSAGES[error["type"]]
    return str(error["msg"]).removeprefix("Value error, ")


def install_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(RequestValidationError)
    async def _validation(_request: Request, exc: RequestValidationError):
        errors: dict[str, str] = {}
        for error in exc.errors():
            loc = [str(part) for part in error["loc"] if part not in ("body", "query", "path")]
            # Annotated validators add their own step to the location; the field is the first part.
            field = loc[0] if loc else "form"
            errors.setdefault(field, _message(error))
        return JSONResponse({"errors": errors}, status_code=422)

    @app.exception_handler(FieldError)
    async def _field(_request: Request, exc: FieldError):
        return JSONResponse({"errors": exc.errors}, status_code=422)

    @app.exception_handler(NotFound)
    async def _not_found(_request: Request, _exc: NotFound):
        return JSONResponse({"detail": "Not found"}, status_code=404)

    @app.exception_handler(StarletteHTTPException)
    async def _http(_request: Request, exc: StarletteHTTPException):
        if exc.status_code == 404:
            return JSONResponse({"detail": "Not found"}, status_code=404)
        return JSONResponse({"detail": exc.detail}, status_code=exc.status_code)
