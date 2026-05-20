from pydantic import BaseModel
from datetime import datetime

class NotificationBase(BaseModel):
    type: str
    title: str
    message: str

class NotificationCreate(NotificationBase):
    driver_id: int

class NotificationResponse(NotificationBase):
    notification_id: int
    driver_id: int
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
