from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.driver import DriverResponse
from app.models.driver import Driver
from app.models.admin import Admin
from app.dependencies.auth import require_admin

router = APIRouter(prefix="/api/drivers", tags=["Drivers"])

@router.get("/", response_model=list[DriverResponse])
async def get_all_drivers(admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver))
    return result.scalars().all()

@router.put("/{driver_id}/deactivate", response_model=DriverResponse)
async def deactivate_driver(driver_id: int, admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Driver).where(Driver.driver_id == driver_id))
    driver = result.scalar_one_or_none()
    if not driver:
        raise HTTPException(status_code=404, detail="Driver not found")
    driver.is_active = False
    await db.commit()
    await db.refresh(driver)
    return driver
