from sqlalchemy import Column, Integer, String, Numeric
from sqlalchemy.orm import relationship
from app.database import Base

class ParkingZone(Base):
    __tablename__ = "parking_zone"

    zone_id = Column(Integer, primary_key=True, index=True)
    zone_name = Column(String(50), unique=True, nullable=False)
    location_description = Column(String(200))
    total_spots = Column(Integer, nullable=False)
    hourly_rate = Column(Numeric(6, 2), nullable=False, default=10.00)
    ev_surcharge = Column(Numeric(6, 2), nullable=False, default=5.00)
    disabled_discount = Column(Numeric(4, 2), nullable=False, default=0.20)

    spots = relationship("ParkingSpot", back_populates="zone")
