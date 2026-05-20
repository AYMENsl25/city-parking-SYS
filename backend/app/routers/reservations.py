from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.reservation import ReservationCreate, ReservationResponse
from app.models.reservation import Reservation
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.models.admin import Admin
from app.services import reservation_service
from app.dependencies.auth import get_current_driver, require_admin

router = APIRouter(prefix="/api/reservations", tags=["Reservations"])

@router.get("/", response_model=list[ReservationResponse])
async def get_all_reservations(admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Reservation).order_by(Reservation.start_time.desc()))
    return result.scalars().all()

@router.get("/my", response_model=list[ReservationResponse])
async def get_my_reservations(current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    # We join vehicle to ensure we only get reservations for vehicles owned by this driver
    result = await db.execute(
        select(Reservation)
        .join(Vehicle)
        .where(Vehicle.driver_id == current_driver.driver_id)
        .order_by(Reservation.start_time.desc())
    )
    return result.scalars().all()

@router.post("/", response_model=ReservationResponse, status_code=status.HTTP_201_CREATED)
async def make_reservation(res_data: ReservationCreate, current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    # Verify the vehicle belongs to the current driver
    result = await db.execute(select(Vehicle).where(Vehicle.vehicle_id == res_data.vehicle_id, Vehicle.driver_id == current_driver.driver_id))
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Vehicle not found or does not belong to you")
        
    return await reservation_service.create_reservation(
        vehicle_id=res_data.vehicle_id,
        spot_id=res_data.spot_id,
        start_time=res_data.start_time,
        end_time=res_data.end_time,
        db=db
    )

@router.put("/{reservation_id}/cancel", response_model=ReservationResponse)
async def cancel_reservation(reservation_id: int, current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Reservation)
        .join(Vehicle)
        .where(Reservation.reservation_id == reservation_id, Vehicle.driver_id == current_driver.driver_id)
    )
    res = result.scalar_one_or_none()
    
    if not res:
        raise HTTPException(status_code=404, detail="Reservation not found")
        
    if res.status != 'active':
        raise HTTPException(status_code=400, detail=f"Cannot cancel a {res.status} reservation")
        
    res.status = 'cancelled'
    await db.commit()
    await db.refresh(res)
    return res
