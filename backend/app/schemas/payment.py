from pydantic import BaseModel
from datetime import datetime
from typing import Optional
from decimal import Decimal

class PaymentBase(BaseModel):
    reservation_id: int
    amount_paid: Decimal
    payment_method: str

class PaymentCreate(PaymentBase):
    transaction_ref: Optional[str] = None

class PaymentResponse(PaymentBase):
    payment_id: int
    payment_date: datetime
    status: str
    transaction_ref: Optional[str] = None

    class Config:
        from_attributes = True
