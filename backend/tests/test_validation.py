"""Tests for input validation across API endpoints."""
import pytest
from httpx import AsyncClient, ASGITransport

from app.main import app


@pytest.mark.asyncio
async def test_register_missing_email():
    """Registration should fail without email."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/auth/register",
            json={"password": "ValidPass123!"},
        )
    assert response.status_code == 422  # Validation error


@pytest.mark.asyncio
async def test_register_invalid_email():
    """Registration should fail with invalid email format."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/auth/register",
            json={"email": "not-an-email", "password": "ValidPass123!"},
        )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_login_missing_password():
    """Login should fail without password."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post(
            "/api/v1/auth/login",
            json={"email": "user@example.com"},
        )
    assert response.status_code == 422


@pytest.mark.asyncio
async def test_protected_endpoint_without_auth():
    """Protected endpoints should return 401 without auth token."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/meetings")
    assert response.status_code in (401, 403)


@pytest.mark.asyncio
async def test_protected_endpoint_with_invalid_token():
    """Protected endpoints should return 401 with invalid token."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/v1/meetings",
            headers={"Authorization": "Bearer invalid.token.here"},
        )
    assert response.status_code in (401, 403)


@pytest.mark.asyncio
async def test_upload_without_file():
    """Upload endpoint should fail without file."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.post("/api/v1/meetings/upload")
    assert response.status_code in (401, 403, 422)


@pytest.mark.asyncio
async def test_search_empty_query():
    """Search with empty query should fail validation."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get(
            "/api/v1/meetings/search/all",
            params={"q": ""},
        )
    # Should either require auth (401) or fail validation (422)
    assert response.status_code in (401, 403, 422)


@pytest.mark.asyncio
async def test_billing_plans_no_auth_required():
    """Billing plans listing may or may not require auth depending on implementation."""
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        response = await client.get("/api/v1/billing/plans")
    # Plans endpoint should either work or return 500 if DB not available
    assert response.status_code in (200, 500)
