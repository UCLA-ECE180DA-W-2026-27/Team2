from fastapi import FastAPI, HTTPException
from plant_care import get_plant_tasks, PlantDataUnavailable

app = FastAPI()


@app.get("/api/plant")
def get_plant():
    return {
        "name": "name: Confirmed frontend and backend are connected",
        "species": "Boston fern",
        "moisture": 52,
        "temperature": 23,
        "source": "simulated",
    }

@app.get("/api/plant/{species_id}/tasks")
def get_species_tasks(species_id: int):
    try:
        result = get_plant_tasks(species_id)
    except PlantDataUnavailable as error:
        raise HTTPException(
            status_code=503,
            detail=str(error)
        ) from None

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Plant requirements not available"
        )

    return result
