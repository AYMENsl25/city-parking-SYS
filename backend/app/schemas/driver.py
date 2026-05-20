from pydantic import BaseModel, EmailStr
from datetime import date
from typing import Optional

class DriverBase(BaseModel):
    full_name: str
    email: EmailStr

class DriverCreate(DriverBase):
    phone_number: str
    password: str

class DriverResponse(DriverBase):
    driver_id: int
    registration_date: date
    is_active: bool

    class Config:
        from_attributes = True
