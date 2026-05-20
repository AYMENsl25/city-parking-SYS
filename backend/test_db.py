import asyncio
from app.database import AsyncSessionLocal
from app.models.driver import Driver

async def check():
    async with AsyncSessionLocal() as db:
        try:
            d = Driver(full_name="test", email="test_new@example.com", password_hash="hash")
            db.add(d)
            await db.commit()
            print("SUCCESS")
        except Exception as e:
            print(f"ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(check())
