from pydantic import BaseModel
from datetime import datetime
from decimal import Decimal

class ViolationBase(BaseModel):
    reservation_id: int
    violation_type: str
    penalty_amount: Decimal

class ViolationCreate(ViolationBase):
    pass

class ViolationResponse(ViolationBase):
    violation_id: int
    violation_time: datetime
    resolved: bool
    paid: bool

    class Config:
        from_attributes = True
