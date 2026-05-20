from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from app.database import get_db
from app.schemas.payment import PaymentCreate, PaymentResponse
from app.models.payment import Payment
from app.models.reservation import Reservation
from app.models.vehicle import Vehicle
from app.models.driver import Driver
from app.models.admin import Admin
from app.services import payment_service
from app.dependencies.auth import get_current_driver, require_admin

router = APIRouter(prefix="/api/payments", tags=["Payments"])

@router.get("/my", response_model=list[PaymentResponse])
async def get_my_payments(current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    result = await db.execute(
        select(Payment)
        .join(Reservation)
        .join(Vehicle)
        .where(Vehicle.driver_id == current_driver.driver_id)
        .order_by(Payment.payment_date.desc())
    )
    return result.scalars().all()

@router.post("/", response_model=PaymentResponse, status_code=status.HTTP_201_CREATED)
async def make_payment(payment_data: PaymentCreate, current_driver: Driver = Depends(get_current_driver), db: AsyncSession = Depends(get_db)):
    # Verify the reservation belongs to the current driver
    result = await db.execute(
        select(Reservation)
        .join(Vehicle)
        .where(Reservation.reservation_id == payment_data.reservation_id, Vehicle.driver_id == current_driver.driver_id)
    )
    if not result.scalar_one_or_none():
        raise HTTPException(status_code=403, detail="Reservation not found or does not belong to you")
        
    return await payment_service.process_payment(
        reservation_id=payment_data.reservation_id,
        amount=payment_data.amount_paid,
        method=payment_data.payment_method,
        db=db
    )

@router.get("/", response_model=list[PaymentResponse])
async def get_all_payments(admin: Admin = Depends(require_admin), db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Payment).order_by(Payment.payment_date.desc()))
    return result.scalars().all()
