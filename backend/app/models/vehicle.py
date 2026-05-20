from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class Vehicle(Base):
    __tablename__ = "vehicle"

    vehicle_id = Column(Integer, primary_key=True, index=True)
    driver_id = Column(Integer, ForeignKey("driver.driver_id"), nullable=False)
    plate_number = Column(String(20), unique=True, nullable=False)
    vehicle_type = Column(String(30), nullable=False)
    color = Column(String(30))

    driver = relationship("Driver", back_populates="vehicles")
    reservations = relationship("Reservation", back_populates="vehicle")
