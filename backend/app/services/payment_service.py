from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from decimal import Decimal
from app.models.reservation import Reservation
from app.models.payment import Payment

async def process_payment(reservation_id: int, amount: Decimal, method: str, db: AsyncSession) -> Payment:
    # 1. Fetch reservation
    result = await db.execute(select(Reservation).where(Reservation.reservation_id == reservation_id))
    reservation = result.scalar_one_or_none()
    
    if not reservation:
        raise HTTPException(status_code=404, detail="Reservation not found")
        
    # 2. Verify status
    if reservation.status != 'active':
        raise HTTPException(status_code=400, detail=f"Cannot pay for a {reservation.status} reservation")
        
    # 3. Verify amount matches
    # Optional: allow partial payments or overpayments? Standard is exact match.
    if amount < reservation.total_fee:
        raise HTTPException(status_code=400, detail="Payment amount is less than total fee")
        
    # 4. Insert Payment
    new_payment = Payment(
        reservation_id=reservation_id,
        amount_paid=amount,
        payment_method=method,
        status='paid'
    )
    db.add(new_payment)
    
    # 5. Update Reservation status
    reservation.status = 'completed'
    
    await db.commit()
    await db.refresh(new_payment)
    
    # Trigger 'payment_confirmed' notification (implementation coming up)
    
    return new_payment
