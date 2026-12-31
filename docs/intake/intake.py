"""Public Fraction ERP intake. Run separately from the authenticated markt app."""
from datetime import UTC, datetime, timedelta
from uuid import UUID

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from sqlalchemy import func, select

from app.database import lead_mail, session_scope, website_submissions as submissions
from app.lead_magnets import RESOURCES, download
from app.website_forms import Submission, record
from app.workspace import SMARTSPANNER

if SMARTSPANNER:
    raise RuntimeError("Fraction ERP intake requires the Fraction ERP workspace")

ORIGINS = ["https://fractionerp.com", "https://www.fractionerp.com"]
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None, redirect_slashes=False)
app.add_middleware(CORSMiddleware, allow_origins=ORIGINS, allow_methods=["POST"],
                   allow_headers=["Content-Type"])


@app.post("/api/website/forms")
async def submit(request: Request):
    origin = request.headers.get("origin")
    if origin not in ORIGINS:
        raise HTTPException(403)
    if request.headers.get("content-type", "").split(";")[0] != "application/json":
        raise HTTPException(415)
    body = bytearray()
    async for chunk in request.stream():
        if len(body) + len(chunk) > 32768:
            raise HTTPException(413)
        body.extend(chunk)
    try:
        item = Submission.model_validate_json(body)
    except ValueError:
        raise HTTPException(422) from None
    if not item.page.startswith(origin + "/") or item.id.version != 4:
        raise HTTPException(422)
    uid = str(item.id)
    async with session_scope() as session, session.begin():
        # Bound resource emails to a recipient even across different client IPs.
        if item.form in RESOURCES:
            email = item.fields["email"]
            await session.execute(select(func.pg_advisory_xact_lock(func.hashtext(email))))
            recent = await session.scalar(select(func.count()).select_from(submissions).where(
                submissions.c.received > datetime.now(UTC) - timedelta(hours=1),
                submissions.c.form.in_(RESOURCES), submissions.c.fields["email"].as_string() == email,
                submissions.c.id != uid))
            if recent >= 8:
                raise HTTPException(429)
        await record(session, item)
        version = await session.scalar(select(lead_mail.c.magnet_id).where(lead_mail.c.submission_id == uid))
        if item.form in RESOURCES and not version:
            raise HTTPException(503)
    return JSONResponse({"accepted": True, "pdf_version": version}, status_code=202,
                        headers={"Cache-Control": "no-store"})


@app.get("/api/lead-magnets/pdf/{version}")
async def pdf(version: UUID):
    return await download(str(version))
