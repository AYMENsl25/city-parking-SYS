import asyncio
from app.database import AsyncSessionLocal
from app.models.driver import Driver
from app.models.driver_phone import DriverPhone

async def check():
    async with AsyncSessionLocal() as db:
        try:
            # 1. Add driver
            new_driver = Driver(
                full_name="test5",
                email="test5@example.com",
                password_hash="hash"
            )
            db.add(new_driver)
            await db.commit()
            await db.refresh(new_driver)
            print("Driver inserted successfully, ID:", new_driver.driver_id)
            
            # 2. Add phone
            new_phone = DriverPhone(
                driver_id=new_driver.driver_id,
                phone_number="123456",
                phone_type="mobile"
            )
            db.add(new_phone)
            await db.commit()
            print("Phone inserted successfully")
            
        except Exception as e:
            print(f"DATABASE ERROR: {e}")

if __name__ == "__main__":
    asyncio.run(check())
