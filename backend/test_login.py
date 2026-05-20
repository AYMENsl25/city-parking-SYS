import asyncio
from app.database import AsyncSessionLocal
from sqlalchemy import select
from app.models.driver import Driver
from app.services import auth_service

async def check():
    async with AsyncSessionLocal() as db:
        try:
            # Check login query
            result = await db.execute(select(Driver).where(Driver.email == "test2@example.com"))
            driver = result.scalar_one_or_none()
            print(f"Driver found: {driver}")
        except Exception as e:
            print(f"ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(check())
