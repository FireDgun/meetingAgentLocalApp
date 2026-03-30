import httpx

from app.config import settings

GROW_API_BASE = "https://api.grow-il.com/v1"


class GrowService:
    def __init__(self):
        self.api_key = settings.GROW_API_KEY
        self.headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json",
        }

    async def create_customer(self, email: str, name: str) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{GROW_API_BASE}/customers",
                headers=self.headers,
                json={"email": email, "name": name},
            )
            response.raise_for_status()
            return response.json()

    async def create_subscription(self, customer_id: str, plan_id: str) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                f"{GROW_API_BASE}/subscriptions",
                headers=self.headers,
                json={"customer_id": customer_id, "plan_id": plan_id},
            )
            response.raise_for_status()
            return response.json()

    async def cancel_subscription(self, subscription_id: str) -> dict:
        async with httpx.AsyncClient() as client:
            response = await client.delete(
                f"{GROW_API_BASE}/subscriptions/{subscription_id}",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()

    async def get_plans(self) -> list:
        async with httpx.AsyncClient() as client:
            response = await client.get(
                f"{GROW_API_BASE}/plans",
                headers=self.headers,
            )
            response.raise_for_status()
            return response.json()


grow_service = GrowService()
