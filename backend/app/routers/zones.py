from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.future import select
from sqlalchemy import text
from datetime import datetime
from typing import Optional
from app.database import get_db
from app.schemas.parking import ZoneResponse, SpotResponse
from app.models.parking_zone import ParkingZone
from app.models.parking_spot import ParkingSpot

router = APIRouter(prefix="/api/zones", tags=["Zones & Spots"])

@router.get("/", response_model=list[ZoneResponse])
async def get_all_zones(db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ParkingZone))
    return result.scalars().all()

@router.get("/{zone_id}/spots", response_model=list[SpotResponse])
async def get_spots_in_zone(zone_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(ParkingSpot).where(ParkingSpot.zone_id == zone_id))
    return result.scalars().all()

@router.get("/{zone_id}/available-spots")
async def get_available_spots(
    zone_id: int, 
    start_time: datetime, 
    end_time: datetime, 
    db: AsyncSession = Depends(get_db)
):
    """
    Returns spots that are NOT booked for the requested time frame.
    Uses Postgres raw SQL to find spots with no overlapping active reservations.
    """
    query = text("""
        SELECT ps.spot_id, ps.spot_number, ps.spot_type, ps.floor_level
        FROM parking_spot ps
        WHERE ps.zone_id = :zone_id
        AND NOT EXISTS (
            SELECT 1 FROM reservation r
            WHERE r.spot_id = ps.spot_id
            AND r.status = 'active'
            AND tstzrange(r.start_time, r.end_time) && tstzrange(:start, :end)
        )
    """)
    
    result = await db.execute(query, {
        "zone_id": zone_id,
        "start": start_time,
        "end": end_time
    })
    
    spots = result.mappings().all()
    return spots
