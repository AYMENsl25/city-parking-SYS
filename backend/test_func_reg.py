import asyncio
from app.database import AsyncSessionLocal
from app.routers.auth import register
from app.schemas.driver import DriverCreate

async def test_reg():
    async with AsyncSessionLocal() as db:
        try:
            data = DriverCreate(
                full_name="test_func",
                email="test_func@example.com",
                phone_number="123456",
                password="test"
            )
            res = await register(driver_data=data, db=db)
            print("SUCCESS:", res)
        except Exception as e:
            import traceback
            traceback.print_exc()

if __name__ == "__main__":
    asyncio.run(test_reg())
