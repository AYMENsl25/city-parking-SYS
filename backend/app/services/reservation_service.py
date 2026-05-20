from decimal import Decimal
from datetime import datetime
from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import text
from app.models.parking_zone import ParkingZone
from app.models.parking_spot import ParkingSpot
from app.models.reservation import Reservation

def calculate_fee(hours: float, zone: ParkingZone, spot: ParkingSpot) -> Decimal:
    # Minimum 30 minutes billed (0.5 hours)
    billable_hours = max(hours, 0.5)
    
    base = Decimal(str(billable_hours)) * zone.hourly_rate
    
    if spot.spot_type == 'EV':
        base += zone.ev_surcharge * Decimal(str(billable_hours))
    elif spot.spot_type == 'disabled':
        base *= (Decimal('1.0') - zone.disabled_discount)
        
    return base.quantize(Decimal('0.01'))

async def create_reservation(vehicle_id: int, spot_id: int, start_time: datetime, end_time: datetime, db: AsyncSession) -> Reservation:
    if start_time >= end_time:
        raise HTTPException(status_code=400, detail="End time must be after start time")
        
    # 1. Check if spot exists and get zone pricing
    result = await db.execute(select(ParkingSpot).where(ParkingSpot.spot_id == spot_id))
    spot = result.scalar_one_or_none()
    if not spot:
        raise HTTPException(status_code=404, detail="Parking spot not found")
        
    result = await db.execute(select(ParkingZone).where(ParkingZone.zone_id == spot.zone_id))
    zone = result.scalar_one_or_none()
    
    # 2. Check for time overlap using Postgres raw SQL for overlap detection
    # Using the && operator on tstzrange to see if any active reservation overlaps
    overlap_query = text("""
        SELECT 1 FROM reservation 
        WHERE spot_id = :spot_id 
        AND status = 'active'
        AND tstzrange(start_time, end_time) && tstzrange(:start_time, :end_time)
    """)
    result = await db.execute(overlap_query, {
        "spot_id": spot_id, 
        "start_time": start_time, 
        "end_time": end_time
    })
    
    if result.scalar_one_or_none():
        raise HTTPException(status_code=400, detail="Spot is already reserved for this time period")
        
    # 3. Calculate Fee
    duration_hours = (end_time - start_time).total_seconds() / 3600.0
    total_fee = calculate_fee(duration_hours, zone, spot)
    
    # 4. Insert Reservation
    new_res = Reservation(
        vehicle_id=vehicle_id,
        spot_id=spot_id,
        start_time=start_time,
        end_time=end_time,
        status='active',
        total_fee=total_fee
    )
    
    db.add(new_res)
    await db.commit()
    await db.refresh(new_res)
    
    # Normally we would trigger a notification here as well.
    return new_res
