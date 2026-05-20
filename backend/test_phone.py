import asyncio
from app.database import AsyncSessionLocal
from app.models.driver import Driver
from app.models.driver_phone import DriverPhone

async def check():
    async with AsyncSessionLocal() as db:
        try:
            p = DriverPhone(driver_id=1, phone_number="123")
            db.add(p)
            await db.commit()
            print("SUCCESS PHONE")
        except Exception as e:
            print(f"ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(check())
