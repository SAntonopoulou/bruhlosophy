from sqlmodel import create_engine, SQLModel

DATABASE_URL = "sqlite:///database.db"

engine = create_engine(DATABASE_URL, echo=False) # Set to False for production

def create_db_and_tables():
    SQLModel.metadata.create_all(engine)
