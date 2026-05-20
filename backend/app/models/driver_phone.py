from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base

class DriverPhone(Base):
    __tablename__ = "driver_phone"

    driver_id = Column(Integer, ForeignKey("driver.driver_id"), primary_key=True, nullable=False)
    phone_number = Column(String(20), primary_key=True, nullable=False)
    phone_type = Column(String(20), default="mobile")

    driver = relationship("Driver", back_populates="phones")
