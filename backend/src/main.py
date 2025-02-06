from fastapi import FastAPI

from .gtfsr_client import gtfsr_connection

from .router import api

app = FastAPI()

app.include_router(api)
