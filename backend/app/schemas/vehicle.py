from pydantic import BaseModel
from typing import Optional

class VehicleBase(BaseModel):
    plate_number: str
    vehicle_type: str
    color: Optional[str] = None

class VehicleCreate(VehicleBase):
    pass

class VehicleResponse(VehicleBase):
    vehicle_id: int
    driver_id: int

    class Config:
        from_attributes = True
