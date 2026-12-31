"""Integration check for an empty disposable forms_test database only."""
import asyncio
import os
from pathlib import Path
from unittest.mock import AsyncMock, patch
from uuid import uuid4

import httpx
from sqlalchemy import insert, select, text

from app import lead_mail, website_worker
from app.config import Settings
from app.database import create_engine, leads, magnet_versions, metadata, session_scope
from app.website_forms import NOTICE
from intake import app


async def check():
    port = int(os.environ["TEST_PORT"])
    url = f"postgresql+asyncpg://postgres@127.0.0.1:{port}/forms_test"
    os.environ["DATABASE_URL"] = url.replace("postgres@", "fraction_intake@")
    settings = Settings(database_url=url, website_export_enabled=True, hubspot_service_key="mock",
                        lead_host="mock", lead_sender="from@example.org", lead_recipient="sales@example.org",
                        lead_username="mock", lead_password="mock")
    engine = create_engine(settings)
    version = str(uuid4())
    async with engine.begin() as conn:
        await conn.run_sync(metadata.create_all)
        if not await conn.scalar(text("SELECT 1 FROM pg_roles WHERE rolname='fraction_intake'")):
            await conn.execute(text("CREATE ROLE fraction_intake LOGIN"))
        for grant in Path(__file__).with_name("grants.sql").read_text().split(";"):
            if grant.strip():
                await conn.execute(text(grant))
        await conn.execute(insert(magnet_versions).values(id=version, form="implementation_guide",
            filename="guide.pdf", pdf=b"%PDF-test", subject="Guide", body="Hi {{first_name}}"))
    await engine.dispose()
    origin = "https://fractionerp.com"
    path = "/api/website/forms"
    fields = dict(firstname="A", lastname="B", company="C", email=f"{uuid4()}@example.org",
                  country="UK", preferred_contact_method="Email")
    data = dict(form="demo_request", id=str(uuid4()), fields=fields, page=origin+"/book-a-demo/")
    async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://test",
                                 headers={"Origin": origin}) as client:
        for route in ["/api/contacts", "/docs", "/openapi.json"]:
            assert (await client.get(route)).status_code == 404
        assert (await client.post(path, json=data, headers={"Origin": "https://example.org"})).status_code == 403
        assert (await client.post(path, json=dict(data, marketing=True))).status_code == 422
        for _ in range(2):
            assert (await client.post(path, json=data)).status_code == 202
        data.update(form="implementation_guide", id=str(uuid4()))
        result = await client.post(path, json=data)
        assert result.json()["pdf_version"] == version
        assert (await client.get("/api/lead-magnets/pdf/"+version)).content == b"%PDF-test"
        async with session_scope(settings) as session:
            with patch.object(website_worker, "export_contact", new_callable=AsyncMock, return_value="123") as export:
                await website_worker.process_website(session, settings)
                export.assert_not_called()
                data.update(id=str(uuid4()), form="demo_request", marketing=True, notice=NOTICE)
                assert (await client.post(path, json=data)).status_code == 202
                await website_worker.process_website(session, settings)
                export.assert_awaited_once()
            with patch.object(lead_mail, "send") as send:
                for _ in range(5):
                    await lead_mail.deliver_next(session, settings)
                messages = [call.args[0] for call in send.call_args_list]
                assert len(messages) == 4
                assert sum(m["To"] == settings.lead_recipient for m in messages) == 3
                pdf, = [m for m in messages if m["To"] == fields["email"]]
                assert next(pdf.iter_attachments()).get_payload(decode=True) == b"%PDF-test"
            assert await session.scalar(select(leads.c.activity_count).where(leads.c.email == fields["email"])) == 3
    print("Passed: restricted routes, consent, deduplication, contact, sales alerts, PDF and export")


asyncio.run(check())
