from database.db import engine, Base
from database import models

print("Creating FinSight database tables...")

Base.metadata.create_all(bind=engine)

print("Database tables created successfully!")