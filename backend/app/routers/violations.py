from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.violation import ViolationCreate, ViolationResponse
from app.models.violation import Violation
from app.models.reservation import Reservation
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.models.admin import Admin
from app.dependencies.auth import get_current_driver, require_admin

router = APIRouter(prefix="/api/violations", tags=["Violations"])

@router.get("/my", response_model=list[ViolationResponse])
async def get_my_violations(current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Violation)
        .join(Reservation)
        .join(Vehicle)
        .where(Vehicle.driver_id == current_driver.driver_id)
        .order_by(Violation.violation_time.desc())
    )
    return result.scalars().all()

@router.get("/", response_model=list[ViolationResponse])
async def get_all_violations(admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Violation).order_by(Violation.violation_time.desc()))
    return result.scalars().all()

@router.post("/", response_model=ViolationResponse, status_code=status.HTTP_201_CREATED)
async def create_violation(violation_data: ViolationCreate, admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    # Verify reservation exists
    result = await db.execute(select(Reservation).where(Reservation.reservation_id == violation_data.reservation_id))
    reservation = result.scalar_one_or_none()
    
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
        
    # Mark reservation as violated
    reservation.status = 'violated'
    
    new_violation = Violation(
        reservation_id=violation_data.reservation_id,
        violation_type=violation_data.violation_type,
        penalty_amount=violation_data.penalty_amount
    )
    
    db.add(new_violation)
    await db.commit()
    await db.refresh(new_violation)
    return new_violation

@router.put("/{violation_id}/resolve", response_model=ViolationResponse)
async def resolve_violation(violation_id: int, admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Violation).where(Violation.violation_id == violation_id))
    violation = result.scalar_one_or_none()
    
    if not violation:
        raise HTTPException(status_code=404, detail="Violation not found")
        
    violation.resolved = True
    violation.paid = True # Assuming resolved implies paid here
    
    await db.commit()
    await db.refresh(violation)
    return violation
