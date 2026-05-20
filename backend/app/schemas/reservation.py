from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from decimal import Decimal

class ReservationBase(BaseModel):
    vehicle_id: int
    spot_id: int
    start_time: datetime
    end_time: datetime

class ReservationCreate(ReservationBase):
    pass

class ReservationResponse(ReservationBase):
    reservation_id: int
    status: str
    total_fee: Optional[Decimal] = None
    created_at: datetime

    class Config:
        from_attributes = True
