from sqlalchemy import Column, Integer, String, Boolean, Date
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base

class Driver(Base):
    __tablename__ = "driver"

    driver_id = Column(Integer, primary_key=True, index=True)
    full_name = Column(String(200), nullable=False)
    email = Column(String(100), unique=True, nullable=False)
    password_hash = Column(String(200), nullable=False)
    registration_date = Column(Date, server_default=func.current_date(), nullable=False)
    is_active = Column(Boolean, default=True)

    phones = relationship("DriverPhone", back_populates="driver")
    vehicles = relationship("Vehicle", back_populates="driver")
    notifications = relationship("Notification", back_populates="driver")
