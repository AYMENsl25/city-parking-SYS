from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class ParkingSpot(Base):
    __tablename__ = "parking_spot"

    spot_id = Column(Integer, primary_key=True, index=True)
    zone_id = Column(Integer, ForeignKey("parking_zone.zone_id"), nullable=False)
    spot_number = Column(String(10), unique=True, nullable=False)
    spot_type = Column(String(20), nullable=False) # 'regular', 'EV', 'disabled'
    floor_level = Column(Integer, nullable=False, default=1)

    zone = relationship("ParkingZone", back_populates="spots")
    reservations = relationship("Reservation", back_populates="spot")
