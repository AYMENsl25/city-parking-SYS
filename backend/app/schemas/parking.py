from pydantic import BaseModel
from typing import Optional
from decimal import Decimal

class SpotBase(BaseModel):
    spot_number: str
    spot_type: str
    floor_level: int

class SpotResponse(SpotBase):
    spot_id: int
    zone_id: int

    class Config:
        from_attributes = True

class ZoneBase(BaseModel):
    zone_name: str
    location_description: Optional[str] = None
    total_spots: int
    hourly_rate: Decimal
    ev_surcharge: Decimal
    disabled_discount: Decimal

class ZoneResponse(ZoneBase):
    zone_id: int
    spots: list[SpotResponse] = []

    class Config:
        from_attributes = True
