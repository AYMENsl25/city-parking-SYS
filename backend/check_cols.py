import asyncio
from app.database import AsyncSessionLocal
from sqlalchemy import text

async def check():
    async with AsyncSessionLocal() as db:
        result = await db.execute(text("SELECT column_name FROM information_schema.columns WHERE table_name = 'driver_phone';"))
        for row in result:
            print(row)

if __name__ == "__main__":
    asyncio.run(check())
